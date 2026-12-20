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

        // A smooth surface where the distance field d is zero (negative inside), in local coordinates
        // from min to max, sampled every `cell`. Built with surface nets: one vertex in each grid cell
        // the surface crosses, and a quad across each grid edge it crosses. place() moves a local point
        // into the world and turn() a local direction; normals come from the field's slope.
        public void Field(string mat, Vector3 min, Vector3 max, float cell, Func<Vector3, float> d, Func<Vector3, Vector3> place, Func<Vector3, Vector3> turn)
        {
            int nx = Mathf.CeilToInt((max.x - min.x) / cell) + 1, ny = Mathf.CeilToInt((max.y - min.y) / cell) + 1, nz = Mathf.CeilToInt((max.z - min.z) / cell) + 1;
            if (nx < 2 || ny < 2 || nz < 2) return;
            int I(int x, int y, int z) => (z * ny + y) * nx + x;
            int C(int x, int y, int z) => (z * (ny - 1) + y) * (nx - 1) + x;
            var val = new float[nx * ny * nz];
            for (int z = 0; z < nz; z++)
                for (int y = 0; y < ny; y++)
                    for (int x = 0; x < nx; x++)
                        val[I(x, y, z)] = d(min + new Vector3(x, y, z) * cell);

            var part = P(mat);
            var vid = new int[(nx - 1) * (ny - 1) * (nz - 1)];
            float e = cell * 0.5f;
            for (int z = 0; z < nz - 1; z++)
                for (int y = 0; y < ny - 1; y++)
                    for (int x = 0; x < nx - 1; x++)
                    {
                        vid[C(x, y, z)] = -1;
                        var sum = Vector3.zero; int count = 0;
                        for (int c = 0; c < 8; c++)
                            for (int bit = 1; bit < 8; bit <<= 1)
                            {
                                if ((c & bit) != 0) continue;
                                int c2 = c | bit;
                                float v0 = val[I(x + (c & 1), y + ((c >> 1) & 1), z + ((c >> 2) & 1))];
                                float v1 = val[I(x + (c2 & 1), y + ((c2 >> 1) & 1), z + ((c2 >> 2) & 1))];
                                if ((v0 < 0f) == (v1 < 0f)) continue;
                                float t = v0 / (v0 - v1);
                                var p0 = new Vector3(c & 1, (c >> 1) & 1, (c >> 2) & 1);
                                var p1 = new Vector3(c2 & 1, (c2 >> 1) & 1, (c2 >> 2) & 1);
                                sum += Vector3.Lerp(p0, p1, t); count++;
                            }
                        if (count == 0) continue;
                        var local = min + (new Vector3(x, y, z) + sum / count) * cell;
                        var grad = new Vector3(
                            d(local + Vector3.right * e) - d(local - Vector3.right * e),
                            d(local + Vector3.up * e) - d(local - Vector3.up * e),
                            d(local + Vector3.forward * e) - d(local - Vector3.forward * e));
                        var n = turn(grad.sqrMagnitude > 1e-12f ? grad.normalized : Vector3.up);
                        vid[C(x, y, z)] = Vert(mat, place(local), n, n);
                    }

            // A quad across each crossed edge, wound to face along the normals.
            void Face(int a, int b, int c, int dd)
            {
                if (a < 0 || b < 0 || c < 0 || dd < 0) return;
                var pa = part.v[a]; var pb = part.v[b]; var pc = part.v[c]; var pd = part.v[dd];
                var face = Vector3.Cross(pb - pa, pc - pa) + Vector3.Cross(pc - pa, pd - pa);
                var want = part.n[a] + part.n[b] + part.n[c] + part.n[dd];
                if (Vector3.Dot(face, want) < 0f) { var s = b; b = dd; dd = s; }
                Index(mat, a, b, c); Index(mat, a, c, dd);
            }
            for (int z = 1; z < nz - 1; z++)
                for (int y = 1; y < ny - 1; y++)
                    for (int x = 0; x < nx - 1; x++)
                        if ((val[I(x, y, z)] < 0f) != (val[I(x + 1, y, z)] < 0f))
                            Face(vid[C(x, y - 1, z - 1)], vid[C(x, y, z - 1)], vid[C(x, y, z)], vid[C(x, y - 1, z)]);
            for (int z = 1; z < nz - 1; z++)
                for (int y = 0; y < ny - 1; y++)
                    for (int x = 1; x < nx - 1; x++)
                        if ((val[I(x, y, z)] < 0f) != (val[I(x, y + 1, z)] < 0f))
                            Face(vid[C(x - 1, y, z - 1)], vid[C(x, y, z - 1)], vid[C(x, y, z)], vid[C(x - 1, y, z)]);
            for (int z = 0; z < nz - 1; z++)
                for (int y = 1; y < ny - 1; y++)
                    for (int x = 1; x < nx - 1; x++)
                        if ((val[I(x, y, z)] < 0f) != (val[I(x, y, z + 1)] < 0f))
                            Face(vid[C(x - 1, y - 1, z)], vid[C(x, y - 1, z)], vid[C(x, y, z)], vid[C(x - 1, y, z)]);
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
