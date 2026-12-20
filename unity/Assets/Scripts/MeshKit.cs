// Builds the view's meshes: one mesh per material, rebuilt whenever the view changes. Shapes are
// flat-shaded (each face its own normal), except the ground, which is smooth. Every face also gets
// texture coordinates, projected from the world along its main axis, so textures line up across shapes.
using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace Unremembered
{
    public class MeshKit
    {
        const float UvScale = 0.25f;  // one texture repeat every 4 metres

        class Part
        {
            public readonly List<Vector3> v = new List<Vector3>();
            public readonly List<Vector3> n = new List<Vector3>();
            public readonly List<Vector2> uv = new List<Vector2>();
            public readonly List<int> t = new List<int>();
            public Mesh mesh;
            public MeshRenderer renderer;
        }

        readonly Dictionary<string, Part> parts = new Dictionary<string, Part>();
        readonly Transform parent;
        readonly Func<string, Material> material;

        public MeshKit(Transform parent, Func<string, Material> material)
        {
            this.parent = parent;
            this.material = material;
        }

        public void Begin()
        {
            foreach (var p in parts.Values) { p.v.Clear(); p.n.Clear(); p.uv.Clear(); p.t.Clear(); }
        }

        public void Apply()
        {
            foreach (var pair in parts)
            {
                var p = pair.Value;
                if (p.mesh == null)
                {
                    var go = new GameObject(pair.Key);
                    go.transform.SetParent(parent, false);
                    p.mesh = new Mesh { name = pair.Key, indexFormat = IndexFormat.UInt32 };
                    go.AddComponent<MeshFilter>().sharedMesh = p.mesh;
                    p.renderer = go.AddComponent<MeshRenderer>();
                    p.renderer.shadowCastingMode = ShadowCastingMode.On;
                    p.renderer.receiveShadows = true;
                }
                p.renderer.sharedMaterial = material(pair.Key);
                p.mesh.Clear();
                p.mesh.SetVertices(p.v);
                p.mesh.SetNormals(p.n);
                p.mesh.SetUVs(0, p.uv);
                p.mesh.SetTriangles(p.t, 0);
                p.mesh.RecalculateBounds();
            }
        }

        Part P(string mat)
        {
            if (!parts.TryGetValue(mat, out var p)) { p = new Part(); parts[mat] = p; }
            return p;
        }

        static Vector2 Project(Vector3 p, Vector3 n)
        {
            float ax = Mathf.Abs(n.x), ay = Mathf.Abs(n.y), az = Mathf.Abs(n.z);
            if (ay >= ax && ay >= az) return new Vector2(p.x, p.z) * UvScale;
            if (ax >= az) return new Vector2(p.z, p.y) * UvScale;
            return new Vector2(p.x, p.y) * UvScale;
        }

        // One smooth vertex, for the ground. Returns its index.
        // `face` chooses how the texture is laid on: up for flat ground, sideways for a cliff.
        public int Vert(string mat, Vector3 p, Vector3 n, Vector3 face)
        {
            var part = P(mat);
            part.v.Add(p); part.n.Add(n); part.uv.Add(Project(p, face));
            return part.v.Count - 1;
        }

        public void Index(string mat, int a, int b, int c)
        {
            var part = P(mat);
            part.t.Add(a); part.t.Add(b); part.t.Add(c);
        }

        // A flat triangle, turned to face away from `inside` so it's lit and culled correctly.
        public void Tri(string mat, Vector3 a, Vector3 b, Vector3 c, Vector3 inside)
        {
            var n = Vector3.Cross(b - a, c - a);
            if (n.sqrMagnitude < 1e-12f) return;
            if (Vector3.Dot(n, (a + b + c) / 3f - inside) < 0f) { var s = b; b = c; c = s; n = -n; }
            n.Normalize();
            var part = P(mat);
            int i = part.v.Count;
            part.v.Add(a); part.v.Add(b); part.v.Add(c);
            part.n.Add(n); part.n.Add(n); part.n.Add(n);
            part.uv.Add(Project(a, n)); part.uv.Add(Project(b, n)); part.uv.Add(Project(c, n));
            part.t.Add(i); part.t.Add(i + 1); part.t.Add(i + 2);
        }

        public void Quad(string mat, Vector3 a, Vector3 b, Vector3 c, Vector3 d, Vector3 inside)
        {
            Tri(mat, a, b, c, inside);
            Tri(mat, a, c, d, inside);
        }

        // A flat ground-facing triangle or quad: always faces up.
        public void Flat(string mat, Vector3 a, Vector3 b, Vector3 c, Vector3 d)
        {
            var below = (a + b + c + d) / 4f - Vector3.up;
            Quad(mat, a, b, c, d, below);
        }

        static Vector3 Ring(float angle, float rx, float rz) => new Vector3(Mathf.Cos(angle) * rx, 0f, Mathf.Sin(angle) * rz);

        // A cone standing on `bottom`, with its base closed.
        public void Cone(string mat, Vector3 bottom, float r, float h, int sides)
        {
            var top = bottom + Vector3.up * h;
            var inside = bottom + Vector3.up * (h * 0.3f);
            for (int i = 0; i < sides; i++)
            {
                float a0 = i * Mathf.PI * 2f / sides, a1 = (i + 1) * Mathf.PI * 2f / sides;
                var p0 = bottom + Ring(a0, r, r);
                var p1 = bottom + Ring(a1, r, r);
                Tri(mat, p0, p1, top, inside);
                Tri(mat, p1, p0, bottom, inside + Vector3.up * 0.01f);
            }
        }

        // An upright cylinder with its top closed.
        public void Cylinder(string mat, Vector3 bottom, float r, float h, int sides)
        {
            var up = Vector3.up * h;
            var inside = bottom + up * 0.5f;
            for (int i = 0; i < sides; i++)
            {
                float a0 = i * Mathf.PI * 2f / sides, a1 = (i + 1) * Mathf.PI * 2f / sides;
                var p0 = bottom + Ring(a0, r, r);
                var p1 = bottom + Ring(a1, r, r);
                Quad(mat, p0, p1, p1 + up, p0 + up, inside);
                Tri(mat, p0 + up, p1 + up, bottom + up, inside);
            }
        }

        // A box standing on `bottom`, turned by `yaw` degrees.
        public void Box(string mat, Vector3 bottom, float w, float h, float d, float yaw = 0f)
        {
            var q = Quaternion.Euler(0f, yaw, 0f);
            float x = w / 2f, z = d / 2f;
            Vector3 C(float px, float py, float pz) => bottom + q * new Vector3(px, py, pz);
            var inside = bottom + Vector3.up * (h / 2f);
            Quad(mat, C(-x, 0, -z), C(x, 0, -z), C(x, h, -z), C(-x, h, -z), inside);
            Quad(mat, C(x, 0, z), C(-x, 0, z), C(-x, h, z), C(x, h, z), inside);
            Quad(mat, C(-x, 0, z), C(-x, 0, -z), C(-x, h, -z), C(-x, h, z), inside);
            Quad(mat, C(x, 0, -z), C(x, 0, z), C(x, h, z), C(x, h, -z), inside);
            Quad(mat, C(-x, h, -z), C(x, h, -z), C(x, h, z), C(-x, h, z), inside);
        }

        // A pitched roof on `bottom`, its ridge along the box's width.
        public void Roof(string mat, Vector3 bottom, float w, float d, float h, float yaw = 0f)
        {
            var q = Quaternion.Euler(0f, yaw, 0f);
            float x = w / 2f, z = d / 2f;
            Vector3 C(float px, float py, float pz) => bottom + q * new Vector3(px, py, pz);
            var inside = bottom + Vector3.up * (h * 0.3f);
            Quad(mat, C(-x, 0, -z), C(x, 0, -z), C(x, h, 0), C(-x, h, 0), inside);
            Quad(mat, C(x, 0, z), C(-x, 0, z), C(-x, h, 0), C(x, h, 0), inside);
            Tri(mat, C(-x, 0, -z), C(-x, h, 0), C(-x, 0, z), inside);
            Tri(mat, C(x, 0, z), C(x, h, 0), C(x, 0, -z), inside);
        }

        // Half an ellipsoid sitting on the ground.
        public void Dome(string mat, Vector3 centre, float rx, float rz, float h, int sides = 12, int rings = 4, float yaw = 0f)
        {
            var q = Quaternion.Euler(0f, yaw, 0f);
            var inside = centre + Vector3.up * 0.01f;
            for (int j = 0; j < rings; j++)
            {
                float b0 = j * Mathf.PI / 2f / rings, b1 = (j + 1) * Mathf.PI / 2f / rings;
                for (int i = 0; i < sides; i++)
                {
                    float a0 = i * Mathf.PI * 2f / sides, a1 = (i + 1) * Mathf.PI * 2f / sides;
                    Vector3 D(float a, float b) => centre + q * new Vector3(Mathf.Cos(a) * Mathf.Cos(b) * rx, Mathf.Sin(b) * h, Mathf.Sin(a) * Mathf.Cos(b) * rz);
                    if (j == rings - 1) Tri(mat, D(a0, b0), D(a1, b0), D(a0, b1), inside);
                    else Quad(mat, D(a0, b0), D(a1, b0), D(a1, b1), D(a0, b1), inside);
                }
            }
        }

        // A rough eight-sided lump: heads, boulders, lamps.
        public void Lump(string mat, Vector3 centre, float rx, float ry, float rz)
        {
            var up = centre + Vector3.up * ry;
            var down = centre - Vector3.up * ry;
            var ring = new[] { centre + Vector3.right * rx, centre + Vector3.forward * rz, centre - Vector3.right * rx, centre - Vector3.forward * rz };
            for (int i = 0; i < 4; i++)
            {
                Tri(mat, ring[i], ring[(i + 1) % 4], up, centre);
                Tri(mat, ring[(i + 1) % 4], ring[i], down, centre);
            }
        }

        // A limb from a to b, tapering from r0 to r1, both ends closed.
        public void Limb(string mat, Vector3 a, Vector3 b, float r0, float r1, int sides = 5)
        {
            var axis = b - a;
            if (axis.sqrMagnitude < 1e-8f) return;
            var dir = axis.normalized;
            var u = Vector3.Cross(dir, Mathf.Abs(dir.y) > 0.9f ? Vector3.right : Vector3.up).normalized;
            var w = Vector3.Cross(dir, u);
            var inside = (a + b) / 2f;
            var p = new Vector3[sides];
            var q = new Vector3[sides];
            for (int i = 0; i < sides; i++)
            {
                float ang = (i + 0.5f) * Mathf.PI * 2f / sides;
                var off = u * Mathf.Cos(ang) + w * Mathf.Sin(ang);
                p[i] = a + off * r0;
                q[i] = b + off * r1;
            }
            for (int i = 0; i < sides; i++)
            {
                int j = (i + 1) % sides;
                Quad(mat, p[i], p[j], q[j], q[i], inside);
                Tri(mat, a, p[j], p[i], inside);
                Tri(mat, b, q[i], q[j], inside);
            }
        }

        // A flat disc facing up.
        public void Disc(string mat, Vector3 centre, float rx, float rz, int sides)
        {
            var below = centre - Vector3.up;
            for (int i = 0; i < sides; i++)
            {
                float a0 = i * Mathf.PI * 2f / sides, a1 = (i + 1) * Mathf.PI * 2f / sides;
                Tri(mat, centre, centre + Ring(a0, rx, rz), centre + Ring(a1, rx, rz), below);
            }
        }
    }
}
