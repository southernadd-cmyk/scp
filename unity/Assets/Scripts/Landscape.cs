// The landscape, built from nothing each time the view changes: every shape is generated here, in
// code, from the same squares the spoken description uses. One mesh, one material, one draw call.
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.Rendering;

namespace Unremembered
{
    public class Landscape : MonoBehaviour
    {
        const float Square = 10f;          // metres per map square
        const float HalfView = 1.13f;      // radians: the view's half-width, as in describe.js
        const float HorizontalFov = 100f;  // degrees across the screen

        Camera cam;
        Mesh mesh;
        readonly MeshKit kit = new MeshKit();

        void Awake()
        {
            var camGo = new GameObject("Camera");
            cam = camGo.AddComponent<Camera>();
            cam.transform.position = new Vector3(0f, 3f, -2f);
            cam.transform.rotation = Quaternion.Euler(3f, 0f, 0f);
            cam.nearClipPlane = 0.3f;
            cam.farClipPlane = 400f;
            cam.clearFlags = CameraClearFlags.SolidColor;

            var shader = Resources.Load<Shader>("UnrememberedVertexColor");
            if (shader == null) shader = Shader.Find("Sprites/Default");
            mesh = new Mesh { name = "Landscape", indexFormat = IndexFormat.UInt32 };
            gameObject.AddComponent<MeshFilter>().sharedMesh = mesh;
            gameObject.AddComponent<MeshRenderer>().sharedMaterial = new Material(shader);
        }

        void Update()
        {
            // Keep the same width of view whatever the window's shape.
            float aspect = Mathf.Max(0.3f, cam.aspect);
            float half = HorizontalFov * 0.5f * Mathf.Deg2Rad;
            cam.fieldOfView = Mathf.Clamp(2f * Mathf.Atan(Mathf.Tan(half) / aspect) * Mathf.Rad2Deg, 30f, 100f);
        }

        public void Show(ViewState v)
        {
            // Daylight: already light at dawn, brightest at midday, dimming towards dusk.
            // The same curve as js/view2d.js.
            float t = Mathf.Clamp01(v.hour / 8f), arc = Mathf.Sin(Mathf.PI * t);
            float light = t <= 0.5f ? 0.55f + 0.45f * arc : 0.3f + 0.7f * arc;
            bool hc = v.contrast;
            Color sky = hc ? Color.black : Color.Lerp(new Color(0.05f, 0.07f, 0.13f), new Color(0.62f, 0.72f, 0.82f), light);
            Color horizon = hc ? Color.black : Color.Lerp(new Color(0.16f, 0.12f, 0.16f), new Color(0.86f, 0.84f, 0.8f), light);
            // Warm near the horizon at dawn and dusk, as in js/view2d.js.
            if (!hc) horizon = Color.Lerp(horizon, new Color(0.88f, 0.52f, 0.3f) * Mathf.Lerp(0.5f, 1f, light), (1f - arc) * 0.5f);
            Color snow = hc ? Color.black : Color.Lerp(new Color(0.18f, 0.2f, 0.25f), new Color(0.86f, 0.88f, 0.9f), light);

            // The Quiet is a grey fog, thicker where it's stronger. Not in high contrast: the words say it.
            RenderSettings.fog = !hc && v.quiet > 0.01f;
            RenderSettings.fogMode = FogMode.ExponentialSquared;
            RenderSettings.fogDensity = 0.003f + v.quiet * 0.022f;
            RenderSettings.fogColor = Color.Lerp(horizon, new Color(0.72f, 0.74f, 0.76f), v.quiet);
            cam.backgroundColor = RenderSettings.fog ? RenderSettings.fogColor : sky;

            // A low sun that crosses the sky through the day.
            float sunAngle = Mathf.Lerp(-70f, 70f, Mathf.Clamp01(v.hour / 8f)) * Mathf.Deg2Rad;
            kit.Begin(new Vector3(Mathf.Sin(sunAngle), 0.5f + light * 0.5f, -0.3f).normalized, hc ? 0.75f : 0.55f + light * 0.15f);

            kit.Disc(Vector3.zero, 180f, 180f, 0f, snow, 48, false);
            kit.Band(170f, 70f, horizon, sky);

            if (v.features != null)
            {
                // Far to near, as the page sends them.
                foreach (var f in v.features)
                {
                    if (f == null || string.IsNullOrEmpty(f.kind)) continue;
                    float a = f.x * HalfView, d = f.dist * Square;
                    var at = new Vector3(Mathf.Sin(a) * d, 0f, Mathf.Cos(a) * d);
                    var rnd = new System.Random(Hash(f));
                    Shape(f.kind, at, rnd, hc, light);
                }
            }
            kit.Apply(mesh);
        }

        static int Hash(Feature f)
        {
            unchecked
            {
                int h = 17;
                foreach (char ch in f.kind) h = h * 31 + ch;
                h = h * 31 + Mathf.RoundToInt(f.dist * 100f);
                h = h * 31 + Mathf.RoundToInt(f.x * 1000f);
                return h;
            }
        }

        static float R(System.Random r, float lo, float hi) => lo + (float)r.NextDouble() * (hi - lo);

        // Colours: a normal palette, and a high-contrast one (white shapes on black).
        static Color C(bool hc, float r, float g, float b, float light, float dark = 0.25f)
        {
            if (hc) return Color.white;
            float k = Mathf.Lerp(dark, 1f, light);
            return new Color(r * k, g * k, b * k);
        }

        void Shape(string kind, Vector3 at, System.Random r, bool hc, float light)
        {
            switch (kind)
            {
                case "mountain":
                {
                    float h = R(r, 9f, 15f), w = R(r, 7f, 10f);
                    var peak = at + new Vector3(R(r, -2f, 2f), 0f, 0f);
                    kit.Cone(peak, w, h, 7, C(hc, 0.42f, 0.45f, 0.5f, light));
                    // Snow on the top third.
                    if (!hc) kit.Cone(peak + Vector3.up * h * 0.62f, w * 0.4f, h * 0.38f + 0.05f, 7, C(hc, 0.95f, 0.96f, 0.98f, light, 0.45f));
                    break;
                }
                case "fell":
                    kit.Dome(at, R(r, 6f, 8f), R(r, 5f, 7f), R(r, 2.5f, 4f), C(hc, 0.6f, 0.64f, 0.6f, light));
                    break;
                case "forest":
                    for (int i = 0, n = r.Next(5, 9); i < n; i++)
                    {
                        var p = at + new Vector3(R(r, -4.5f, 4.5f), 0f, R(r, -4.5f, 4.5f));
                        float h = R(r, 4f, 7f);
                        kit.Cone(p, h * 0.28f, h, 6, C(hc, 0.12f, 0.27f, 0.22f, light, 0.4f));
                    }
                    break;
                case "lake":
                    kit.Disc(at, 5.2f, 5.2f, 0.03f, hc ? Color.white : C(hc, 0.84f, 0.9f, 0.95f, light, 0.3f), 20, false);
                    break;
                case "perimeter":
                    for (int i = -2; i <= 2; i++) kit.Box(at + new Vector3(i * 2.2f, 0f, 0f), 0.25f, 3.2f, 0.25f, C(hc, 0.25f, 0.25f, 0.27f, light));
                    kit.Box(at + new Vector3(0f, 2.6f, 0f), 9.5f, 0.15f, 0.15f, C(hc, 0.25f, 0.25f, 0.27f, light));
                    kit.Box(at + new Vector3(0f, 1.4f, 0f), 9.5f, 0.15f, 0.15f, C(hc, 0.25f, 0.25f, 0.27f, light));
                    break;
                case "site":
                    kit.Box(at, 8f, 4f, 6f, C(hc, 0.36f, 0.38f, 0.42f, light));
                    kit.Box(at + new Vector3(2f, 0f, 1f), 1.8f, 9f, 1.8f, C(hc, 0.32f, 0.34f, 0.38f, light));
                    break;
                case "dam":
                    kit.Box(at, 10f, 5f, 2.5f, C(hc, 0.5f, 0.5f, 0.48f, light));
                    break;
                case "outpost":
                case "depot":
                case "sanatorium":
                case "warehouse":
                case "observatory":
                {
                    float w = kind == "warehouse" || kind == "depot" ? 7f : kind == "sanatorium" ? 6f : 4f;
                    var wall = C(hc, 0.4f, 0.37f, 0.34f, light);
                    kit.Box(at, w, 3f, w * 0.7f, wall);
                    kit.Roof(at + Vector3.up * 3f, w, w * 0.7f, 1.6f, C(hc, 0.22f, 0.22f, 0.25f, light));
                    if (kind == "observatory") kit.Dome(at + Vector3.up * 3f, 1.6f, 1.6f, 1.6f, C(hc, 0.75f, 0.76f, 0.78f, light));
                    break;
                }
                case "village":
                case "chapel":
                    for (int i = -1; i <= 1; i++)
                    {
                        var p = at + new Vector3(i * 3f, 0f, R(r, -1.5f, 1.5f));
                        kit.Box(p, 2.2f, 2f, 2.2f, C(hc, 0.45f, 0.4f, 0.36f, light));
                        kit.Roof(p + Vector3.up * 2f, 2.2f, 2.2f, 1.2f, C(hc, 0.25f, 0.23f, 0.24f, light));
                    }
                    if (kind == "chapel") kit.Cone(at + new Vector3(0f, 3.2f, 0f), 0.8f, 4f, 4, C(hc, 0.3f, 0.3f, 0.32f, light));
                    break;
                case "mast":
                    kit.Cone(at, 0.9f, 16f, 3, C(hc, 0.3f, 0.3f, 0.32f, light));
                    kit.Box(at + Vector3.up * 15.6f, 0.4f, 0.4f, 0.4f, hc ? Color.white : new Color(0.9f, 0.15f, 0.1f));
                    break;
                case "tower":
                    kit.Cylinder(at, 1.4f, 9f, 8, C(hc, 0.4f, 0.38f, 0.36f, light));
                    kit.Box(at + Vector3.up * 9f, 3.6f, 1.2f, 3.6f, C(hc, 0.3f, 0.29f, 0.28f, light));
                    break;
                case "stones":
                    for (int i = 0; i < 5; i++)
                    {
                        float a = i / 5f * Mathf.PI * 2f;
                        kit.Box(at + new Vector3(Mathf.Cos(a) * 2.5f, 0f, Mathf.Sin(a) * 2.5f), 0.7f, R(r, 1.6f, 2.6f), 0.5f, C(hc, 0.5f, 0.5f, 0.47f, light));
                    }
                    break;
                case "hushed":
                    // Grey, still figures.
                    for (int i = 0, n = r.Next(5, 9); i < n; i++) Figure(at + new Vector3(R(r, -3f, 3f), 0f, R(r, -2f, 2f)), 1.7f, C(hc, 0.55f, 0.57f, 0.6f, light, 0.45f));
                    break;
                // The anomalies are presences, never detail.
                case "scp173":
                    kit.Cone(at, 0.45f, 2.3f, 4, C(hc, 0.6f, 0.55f, 0.45f, light, 0.4f));
                    break;
                case "scp096":
                    Figure(at, 2.6f, hc ? Color.white : new Color(0.93f, 0.92f, 0.88f));
                    break;
                case "scp682":
                    kit.Dome(at, 5f, 2.2f, 1.6f, C(hc, 0.2f, 0.24f, 0.18f, light, 0.5f));
                    break;
                case "scp049":
                    kit.Cone(at, 0.6f, 2.1f, 6, C(hc, 0.1f, 0.1f, 0.11f, 1f));
                    kit.Octahedron(at + Vector3.up * 2.25f, 0.28f, C(hc, 0.12f, 0.12f, 0.12f, 1f));
                    break;
                case "scp106":
                    kit.Disc(at, 3.5f, 2.2f, 0.05f, hc ? Color.white : new Color(0.08f, 0.06f, 0.04f), 16, false);
                    break;
            }
        }

        void Figure(Vector3 at, float h, Color c)
        {
            kit.Box(at, h * 0.22f, h * 0.8f, h * 0.15f, c);
            kit.Octahedron(at + Vector3.up * (h * 0.9f), h * 0.1f, c);
        }
    }

    // Builds one flat-shaded, vertex-coloured mesh. Light is baked into the colours.
    public class MeshKit
    {
        readonly List<Vector3> v = new List<Vector3>();
        readonly List<Color> c = new List<Color>();
        readonly List<int> t = new List<int>();
        Vector3 sun;
        float ambient;

        public void Begin(Vector3 sunDir, float ambientLight)
        {
            v.Clear(); c.Clear(); t.Clear();
            sun = sunDir; ambient = ambientLight;
        }

        public void Apply(Mesh mesh)
        {
            mesh.Clear();
            mesh.SetVertices(v);
            mesh.SetColors(c);
            mesh.SetTriangles(t, 0);
            mesh.RecalculateBounds();
        }

        void Tri(Vector3 a, Vector3 b, Vector3 d, Color col, bool shade = true)
        {
            if (shade)
            {
                var n = Vector3.Cross(b - a, d - a).normalized;
                if (n.y < 0f) n = -n;
                float k = ambient + (1f - ambient) * Mathf.Max(0f, Vector3.Dot(n, sun));
                col = new Color(col.r * k, col.g * k, col.b * k, 1f);
            }
            int i = v.Count;
            v.Add(a); v.Add(b); v.Add(d);
            c.Add(col); c.Add(col); c.Add(col);
            t.Add(i); t.Add(i + 1); t.Add(i + 2);
        }

        void Quad(Vector3 a, Vector3 b, Vector3 d, Vector3 e, Color col)
        {
            Tri(a, b, d, col); Tri(a, d, e, col);
        }

        public void Cone(Vector3 baseCentre, float radius, float height, int sides, Color col)
        {
            var top = baseCentre + Vector3.up * height;
            for (int i = 0; i < sides; i++)
            {
                float a0 = i * Mathf.PI * 2f / sides, a1 = (i + 1) * Mathf.PI * 2f / sides;
                Tri(baseCentre + new Vector3(Mathf.Cos(a0), 0f, Mathf.Sin(a0)) * radius,
                    baseCentre + new Vector3(Mathf.Cos(a1), 0f, Mathf.Sin(a1)) * radius, top, col);
            }
        }

        public void Cylinder(Vector3 baseCentre, float radius, float height, int sides, Color col)
        {
            var up = Vector3.up * height;
            for (int i = 0; i < sides; i++)
            {
                float a0 = i * Mathf.PI * 2f / sides, a1 = (i + 1) * Mathf.PI * 2f / sides;
                var p0 = baseCentre + new Vector3(Mathf.Cos(a0), 0f, Mathf.Sin(a0)) * radius;
                var p1 = baseCentre + new Vector3(Mathf.Cos(a1), 0f, Mathf.Sin(a1)) * radius;
                Quad(p0, p1, p1 + up, p0 + up, col);
            }
        }

        // A box standing on the ground at `bottom`.
        public void Box(Vector3 bottom, float w, float h, float d, Color col)
        {
            float x = w / 2f, z = d / 2f;
            Vector3 P(float px, float py, float pz) => bottom + new Vector3(px, py, pz);
            Quad(P(-x, 0, -z), P(x, 0, -z), P(x, h, -z), P(-x, h, -z), col);
            Quad(P(x, 0, z), P(-x, 0, z), P(-x, h, z), P(x, h, z), col);
            Quad(P(-x, 0, z), P(-x, 0, -z), P(-x, h, -z), P(-x, h, z), col);
            Quad(P(x, 0, -z), P(x, 0, z), P(x, h, z), P(x, h, -z), col);
            Quad(P(-x, h, -z), P(x, h, -z), P(x, h, z), P(-x, h, z), col);
        }

        // A pitched roof whose ridge runs left to right.
        public void Roof(Vector3 bottom, float w, float d, float h, Color col)
        {
            float x = w / 2f, z = d / 2f;
            Vector3 P(float px, float py, float pz) => bottom + new Vector3(px, py, pz);
            Quad(P(-x, 0, -z), P(x, 0, -z), P(x, h, 0), P(-x, h, 0), col);
            Quad(P(x, 0, z), P(-x, 0, z), P(-x, h, 0), P(x, h, 0), col);
            Tri(P(-x, 0, -z), P(-x, h, 0), P(-x, 0, z), col);
            Tri(P(x, 0, z), P(x, h, 0), P(x, 0, -z), col);
        }

        public void Dome(Vector3 centre, float rx, float rz, float h, Color col)
        {
            const int sides = 10, rings = 3;
            for (int j = 0; j < rings; j++)
            {
                float b0 = j * Mathf.PI / 2f / rings, b1 = (j + 1) * Mathf.PI / 2f / rings;
                for (int i = 0; i < sides; i++)
                {
                    float a0 = i * Mathf.PI * 2f / sides, a1 = (i + 1) * Mathf.PI * 2f / sides;
                    Vector3 P(float a, float b) => centre + new Vector3(Mathf.Cos(a) * Mathf.Cos(b) * rx, Mathf.Sin(b) * h, Mathf.Sin(a) * Mathf.Cos(b) * rz);
                    Quad(P(a0, b0), P(a1, b0), P(a1, b1), P(a0, b1), col);
                }
            }
        }

        public void Octahedron(Vector3 centre, float r, Color col)
        {
            var up = centre + Vector3.up * r; var down = centre - Vector3.up * r;
            var ring = new[] { centre + Vector3.right * r, centre + Vector3.forward * r, centre - Vector3.right * r, centre - Vector3.forward * r };
            for (int i = 0; i < 4; i++)
            {
                Tri(ring[i], ring[(i + 1) % 4], up, col);
                Tri(ring[(i + 1) % 4], ring[i], down, col);
            }
        }

        // A flat ellipse lying on the ground.
        public void Disc(Vector3 centre, float rx, float rz, float y, Color col, int sides, bool shade)
        {
            var mid = centre + Vector3.up * y;
            for (int i = 0; i < sides; i++)
            {
                float a0 = i * Mathf.PI * 2f / sides, a1 = (i + 1) * Mathf.PI * 2f / sides;
                Tri(mid, mid + new Vector3(Mathf.Cos(a1) * rx, 0f, Mathf.Sin(a1) * rz), mid + new Vector3(Mathf.Cos(a0) * rx, 0f, Mathf.Sin(a0) * rz), col, shade);
            }
        }

        // The sky: a ring around the world, shading from the horizon colour up to the sky colour.
        public void Band(float radius, float height, Color low, Color high)
        {
            const int sides = 36;
            for (int i = 0; i < sides; i++)
            {
                float a0 = i * Mathf.PI * 2f / sides, a1 = (i + 1) * Mathf.PI * 2f / sides;
                var p0 = new Vector3(Mathf.Cos(a0) * radius, -2f, Mathf.Sin(a0) * radius);
                var p1 = new Vector3(Mathf.Cos(a1) * radius, -2f, Mathf.Sin(a1) * radius);
                var up = Vector3.up * height;
                int k = v.Count;
                v.Add(p0); v.Add(p1); v.Add(p1 + up); v.Add(p0 + up);
                c.Add(low); c.Add(low); c.Add(high); c.Add(high);
                t.Add(k); t.Add(k + 1); t.Add(k + 2); t.Add(k); t.Add(k + 2); t.Add(k + 3);
            }
        }
    }
}
