// Everything standing on the land: trees and rocks, the Perimeter, the places, the Hushed and the
// anomalies. Built in code; where a thing stands within its square comes from its map coordinates,
// so it's in the same spot every time it's seen.
using UnityEngine;

namespace Unremembered
{
    public class Scenery
    {
        readonly MeshKit k;
        readonly Ground g;
        System.Random r;

        // At a place, the camera stands this far south of it. Anything else on the player's own square
        // stands a few metres in front of them, so it's always in view.
        public const float BackAtPlace = 27f;
        const float HereAhead = 7f;
        const float Clear = 7f;   // nothing stands within this of the camera
        Vector3 eye;

        public static bool HasPlace(World w, int x, int y)
        {
            if (w.things == null) return false;
            foreach (var t in w.things)
                if (t != null && t.x == x && t.y == y && t.kind != "hushed" && !t.kind.StartsWith("scp")) return true;
            return false;
        }

        bool NearEye(float x, float z) => new Vector2(x - eye.x, z - eye.z).magnitude < Clear;

        public Scenery(MeshKit kit, Ground ground) { k = kit; g = ground; }

        float R(float lo, float hi) => lo + (float)r.NextDouble() * (hi - lo);
        Vector3 On(float wx, float wz) => new Vector3(wx, g.Height(wx, wz), wz);

        public void Build(World w, Vector3 camera)
        {
            eye = camera;
            faceYaw = w.facing * 45f;
            for (int my = w.y - w.radius; my <= w.y + w.radius; my++)
                for (int mx = w.x - w.radius; mx <= w.x + w.radius; mx++)
                {
                    r = new System.Random(mx * 7919 + my * 104729);
                    Nature(mx, my);
                    // Dead grass through the snow, near enough to see.
                    char cell = g.Cell(mx, my);
                    if ((cell == 'm' || cell == 'f') && Mathf.Abs(mx - w.x) <= 5 && Mathf.Abs(my - w.y) <= 5) Grass(mx, my);
                }
            if (w.things == null) return;
            foreach (var t in w.things)
            {
                if (t == null || string.IsNullOrEmpty(t.kind)) continue;
                r = new System.Random(t.x * 31337 + t.y * 7907 + t.kind.Length);
                var c = Ground.World(t.x, t.y);
                bool here = t.x == w.x && t.y == w.y;
                bool place = t.kind != "hushed" && !t.kind.StartsWith("scp");
                if (here && !place) c = eye + Rig.Ahead(faceYaw) * (t.kind == "hushed" ? 14f : HereAhead);
                // An anomaly in another square stands at its near side, so it reads across the gap.
                else if (t.kind.StartsWith("scp") && !here)
                {
                    var toward = (eye - c); toward.y = 0f;
                    c += toward.normalized * (Ground.Square * 0.3f);
                }
                Thing(t, On(c.x, c.z));
            }
        }

        // Trees and rocks, by the kind of square.
        void Nature(int mx, int my)
        {
            var c = Ground.World(mx, my);
            float half = Ground.Square * 0.45f;
            switch (g.Cell(mx, my))
            {
                case 'F':
                    for (int i = 0, n = r.Next(9, 14); i < n; i++)
                    {
                        float x = c.x + R(-half, half), z = c.z + R(-half, half), h = R(9f, 17f);
                        if (NearEye(x, z)) continue;
                        Pine(On(x, z), h);
                    }
                    break;
                case 'f':
                    for (int i = 0, n = r.Next(1, 4); i < n; i++) Boulder(c.x + R(-half, half), c.z + R(-half, half), R(0.6f, 1.6f));
                    if (r.NextDouble() < 0.35) { float px = c.x + R(-half, half), pz = c.z + R(-half, half); if (!NearEye(px, pz)) Pine(On(px, pz), R(7f, 11f)); }
                    break;
                case 'M':
                    for (int i = 0, n = r.Next(1, 3); i < n; i++) Boulder(c.x + R(-half, half), c.z + R(-half, half), R(1.5f, 3.5f));
                    break;
                case 'm':
                    if (r.NextDouble() < 0.3) Boulder(c.x + R(-half, half), c.z + R(-half, half), R(0.4f, 1.1f));
                    break;
                case 'p':
                    Fence(mx, my);
                    break;
            }
        }

        void Grass(int mx, int my)
        {
            var c = Ground.World(mx, my);
            float half = Ground.Square * 0.48f;
            for (int i = 0, n = r.Next(4, 8); i < n; i++)
            {
                float x = c.x + R(-half, half), z = c.z + R(-half, half);
                if (NearEye(x, z)) continue;
                var root = On(x, z) + Vector3.down * 0.05f;
                for (int b = 0, blades = r.Next(4, 8); b < blades; b++)
                {
                    var foot = root + new Vector3(R(-0.3f, 0.3f), 0f, R(-0.3f, 0.3f));
                    var tip = foot + new Vector3(R(-0.2f, 0.2f), R(0.35f, 0.8f), R(-0.2f, 0.2f));
                    k.Limb("Grass", foot, tip, 0.035f, 0.004f, 3);
                }
            }
        }

        void Pine(Vector3 at, float h)
        {
            k.Limb("Bark", at + Vector3.down * 0.5f, at + Vector3.up * (h * 0.35f), h * 0.03f, h * 0.02f, 5);
            for (int i = 0; i < 4; i++)
            {
                float y = h * (0.2f + 0.18f * i), rad = h * 0.27f * (1f - 0.2f * i), th = h * (0.36f - 0.03f * i);
                k.Cone("Needles", at + Vector3.up * y, rad, th, 7);
                // Snow lying on each tier.
                k.Cone("Snow", at + Vector3.up * (y + th * 0.42f), rad * 0.56f, th * 0.5f, 7);
            }
        }

        void Boulder(float x, float z, float s)
        {
            if (NearEye(x, z)) return;
            var at = On(x, z);
            k.Lump("Rock", at + Vector3.up * (s * 0.3f), s * R(0.9f, 1.4f), s * R(0.6f, 0.9f), s * R(0.8f, 1.3f));
        }

        // The Perimeter: posts, wire and floodlights, running along the edge of the map.
        void Fence(int mx, int my)
        {
            bool northSouth = g.Cell(mx - 1, my) == ' ' || g.Cell(mx + 1, my) == ' ';
            var c = Ground.World(mx, my);
            var along = northSouth ? Vector3.forward : Vector3.right;
            float half = Ground.Square / 2f;
            for (float s = -half; s < half; s += 5f)
            {
                var p = On(c.x + along.x * s, c.z + along.z * s);
                k.Box("Metal", p + Vector3.down, 0.18f, 5f, 0.18f);
            }
            for (int i = 0; i < 4; i++)
            {
                float y = 1.2f + i * 1.1f;
                var a = c - along * half; var b = c + along * half;
                k.Limb("Metal", new Vector3(a.x, g.Height(a.x, a.z) + y, a.z), new Vector3(b.x, g.Height(b.x, b.z) + y, b.z), 0.025f, 0.025f, 3);
            }
            var pole = On(c.x, c.z) + Vector3.Cross(along, Vector3.up) * 1.5f;
            k.Limb("Metal", pole, pole + Vector3.up * 9f, 0.12f, 0.08f, 5);
            k.Box("Flood", pole + Vector3.up * 8.8f, 1.1f, 0.5f, 0.6f);
        }

        void Thing(Thing t, Vector3 at)
        {
            bool ours = t.held != "hushed";
            if (at.y < Ground.IceLevel) at.y = Ground.IceLevel;   // on a lake: stand on the ice, not the lake bed
            switch (t.kind)
            {
                case "site": Site(at, ours); break;
                case "dam": Dam(at); break;
                case "outpost": House(at, 8f, 4f, 6f, ours, true); break;
                case "sanatorium": House(at, 16f, 10f, 9f, ours, false); break;
                case "observatory": Observatory(at, ours); break;
                case "warehouse": Warehouse(at, ours); break;
                case "depot": Depot(at, ours); break;
                case "village": Village(at, false); break;
                case "chapel": Village(at, true); break;
                case "mast": Mast(at); break;
                case "tower": Tower(at, ours); break;
                case "stones": Stones(at); break;
                case "hushed": Hushed(at, t.people); break;
                case "scp173": Scp173(at); break;
                case "scp096": Scp096(at); break;
                case "scp682": Scp682(at); break;
                case "scp049": Scp049(at); break;
                case "scp106": Scp106(at); break;
                case "scp999": Scp999(at); break;
            }
        }

        // A row of windows along one face of a box. Lit if the place is ours.
        void Windows(Vector3 bottom, float w, float d, float yaw, float y, int count, bool lit)
        {
            var q = Quaternion.Euler(0f, yaw, 0f);
            string mat = lit ? "Window" : "Glass";
            for (int side = -1; side <= 1; side += 2)
                for (int i = 0; i < count; i++)
                {
                    float x = (i + 0.5f) / count * w - w / 2f;
                    if (lit && Ground.Hash(i, side, (int)y) < 0.3f) { mat = "Glass"; } else if (lit) mat = "Window";
                    k.Box(mat, bottom + q * new Vector3(x, y, side * (d / 2f + 0.02f)), w / count * 0.45f, 1.3f, 0.12f, yaw);
                }
        }

        void Site(Vector3 at, bool lit)
        {
            float yaw = R(-12f, 12f);
            var q = Quaternion.Euler(0f, yaw, 0f);
            k.Box("Concrete", at + Vector3.down * 2f, 18f, 12f, 12f, yaw);
            Windows(at, 18f, 12f, yaw, 3f, 7, lit);
            Windows(at, 18f, 12f, yaw, 6.5f, 7, lit);
            var tower = at + q * new Vector3(6.5f, 0f, -3.5f);
            k.Box("Concrete", tower + Vector3.down * 2f, 4.5f, 22f, 4.5f, yaw);
            k.Limb("Metal", tower + Vector3.up * 20f, tower + Vector3.up * 30f, 0.15f, 0.05f, 4);
            k.Lump("Lamp", tower + Vector3.up * 30.3f, 0.3f, 0.3f, 0.3f);
            k.Box("Metal", at + q * new Vector3(-4f, 10f, 1f), 3f, 1.6f, 2.5f, yaw);
            k.Box("Metal", at + q * new Vector3(-0.5f, 10f, 2f), 2f, 1.2f, 2f, yaw);
            k.Box("Glass", at + q * new Vector3(0f, 0f, -6.05f), 3.2f, 3f, 0.2f, yaw);
        }

        void Dam(Vector3 at)
        {
            float yaw = R(-8f, 8f);
            k.Box("Concrete", at + Vector3.down * 4f, 26f, 18f, 6f, yaw);
            k.Box("Stone", at + Quaternion.Euler(0f, yaw, 0f) * new Vector3(0f, 0f, -3.2f) + Vector3.down * 4f, 6f, 15f, 0.5f, yaw);
        }

        void House(Vector3 at, float w, float h, float d, bool lit, bool mast)
        {
            float yaw = R(-25f, 25f);
            k.Box("Wall", at + Vector3.down * 1.5f, w, h + 1.5f, d, yaw);
            k.Roof("Roof", at + Vector3.up * h, w + 0.6f, d + 0.6f, Mathf.Min(4f, d * 0.4f), yaw);
            int floors = Mathf.Max(1, Mathf.RoundToInt(h / 3.3f));
            for (int f = 0; f < floors; f++) Windows(at, w, d, yaw, 1f + f * 3.2f, Mathf.Max(2, Mathf.RoundToInt(w / 3f)), lit);
            var q = Quaternion.Euler(0f, yaw, 0f);
            k.Box("Stone", at + q * new Vector3(w * 0.3f, h, 0f), 1f, 3f, 1f, yaw);
            if (mast)
            {
                var m = at + q * new Vector3(-w / 2f - 2f, 0f, 0f);
                k.Limb("Metal", m, m + Vector3.up * 14f, 0.15f, 0.06f, 4);
                k.Lump("Lamp", m + Vector3.up * 14.2f, 0.22f, 0.22f, 0.22f);
            }
        }

        void Observatory(Vector3 at, bool lit)
        {
            House(at, 8f, 5f, 8f, lit, false);
            k.Cylinder("Stone", at + Vector3.up * 5f, 3.2f, 1.5f, 12);
            k.Dome("Metal", at + Vector3.up * 6.5f, 3.4f, 3.4f, 3.4f, 14, 5);
            k.Box("Glass", at + new Vector3(0f, 7f, -2.9f), 0.8f, 2.6f, 1.2f);
        }

        // A furniture store far too big for where it stands (SCP-3008's doors): a long blank block
        // with a flat roof, a pale sign band, and a glass front lit from inside even when nobody is
        // there. Lamp posts and a few abandoned trolleys stand in the snow outside.
        void Warehouse(Vector3 at, bool lit)
        {
            float yaw = R(-12f, 12f);
            var q = Quaternion.Euler(0f, yaw, 0f);
            Vector3 L(float x, float y, float z) => at + q * new Vector3(x, y, z);
            k.Box("Concrete", at + Vector3.down * 1f, 26f, 10f, 16f, yaw);
            k.Box("Metal", L(0f, 9f, 0f), 26.6f, 0.6f, 16.6f, yaw);   // the parapet
            k.Box("Sign", L(0f, 6.4f, -8.08f), 14f, 1.6f, 0.2f, yaw);
            k.Box("Window", L(0f, -1f, -8.05f), 8f, 4.2f, 0.2f, yaw);   // the lit glass front
            for (int i = -2; i <= 2; i++) k.Box("Metal", L(i * 1.6f, -1f, -8.15f), 0.12f, 4.2f, 0.12f, yaw);   // mullions
            k.Box("Metal", L(0f, 3.2f, -9.4f), 10f, 0.35f, 3f, yaw);   // the canopy
            foreach (float s in new[] { -4.8f, 4.8f }) k.Limb("Metal", L(s, -1f, -10.7f), L(s, 3.2f, -10.7f), 0.1f, 0.1f, 5);
            foreach (float s in new[] { -15f, 15f })
            {
                var foot = On(L(s, 0f, -20f).x, L(s, 0f, -20f).z);
                k.Limb("Metal", foot, foot + Vector3.up * 7f, 0.12f, 0.08f, 5);
                k.Box(lit ? "Flood" : "Metal", foot + Vector3.up * 7f, 1.2f, 0.25f, 0.5f, yaw);
            }
            for (int i = 0; i < 3; i++) { var spot = L(R(-9f, 9f), 0f, R(-17f, -12f)); Trolley(On(spot.x, spot.z), yaw + R(-60f, 60f)); }
        }

        void Trolley(Vector3 at, float yaw)
        {
            var q = Quaternion.Euler(0f, yaw, 0f);
            Vector3 L(float x, float y, float z) => at + q * new Vector3(x, y, z);
            foreach (float x in new[] { -0.35f, 0.35f }) foreach (float z in new[] { -0.45f, 0.45f })
                k.Limb("Metal", L(x, 0.05f, z), L(x * 1.15f, 0.95f, z * 1.15f), 0.025f, 0.025f, 3);
            k.Box("Metal", L(0f, 0.95f, 0f), 0.85f, 0.06f, 1.05f, yaw);
            k.Box("Metal", L(0f, 0.4f, 0f), 0.75f, 0.04f, 0.95f, yaw);
            k.Limb("Metal", L(-0.42f, 1.05f, 0.6f), L(0.42f, 1.05f, 0.6f), 0.03f, 0.03f, 4);
        }

        void Depot(Vector3 at, bool lit)
        {
            float yaw = R(-10f, 10f);
            var q = Quaternion.Euler(0f, yaw, 0f);
            k.Box("Wall", at + Vector3.down * 1f, 16f, 7f, 9f, yaw);
            k.Roof("Metal", at + Vector3.up * 6f, 16.6f, 9.6f, 2.4f, yaw);
            Windows(at, 16f, 9f, yaw, 2f, 5, lit);
            for (int s = -1; s <= 1; s += 2)
                k.Box("Metal", at + q * new Vector3(0f, 0f, -7f + s * 0.75f) + Vector3.down * 0.8f, 40f, 1f, 0.15f, yaw);
            k.Box("Rust", at + q * new Vector3(-9f, 0.2f, -7f), 7f, 3f, 2.6f, yaw);
        }

        void Village(Vector3 at, bool chapel)
        {
            int n = chapel ? 3 : 5;
            for (int i = 0; i < n; i++)
            {
                float a = i * Mathf.PI * 2f / n + R(-0.3f, 0.3f), d = R(6f, 10f);
                var p = On(at.x + Mathf.Cos(a) * d, at.z + Mathf.Sin(a) * d);
                float yaw = R(0f, 90f), h = R(1.5f, 3.5f);
                k.Box("Stone", p + Vector3.down, 5f, h + 1f, 4f, yaw);   // ruined: walls at broken heights
                if (r.NextDouble() < 0.4) k.Roof("Roof", p + Vector3.up * h, 5.2f, 4.2f, 2f, yaw);
            }
            if (!chapel) return;
            k.Box("Stone", at + Vector3.down, 6f, 7f, 11f);
            k.Roof("Roof", at + Vector3.up * 6f, 6.4f, 11.4f, 3.5f, 90f);
            k.Box("Stone", at + new Vector3(0f, -1f, 6.5f), 3.4f, 12f, 3.4f);
            k.Cone("Roof", at + new Vector3(0f, 11f, 6.5f), 2.4f, 8f, 4);
            k.Box("Window", at + new Vector3(0f, 2.5f, -5.55f), 1f, 2.2f, 0.12f);
        }

        void Mast(Vector3 at)
        {
            const float h = 48f;
            var top = at + Vector3.up * h;
            for (int i = 0; i < 3; i++)
            {
                float a = i * Mathf.PI * 2f / 3f;
                var foot = at + new Vector3(Mathf.Cos(a), 0f, Mathf.Sin(a)) * 2.2f;
                k.Limb("Metal", foot, top + new Vector3(Mathf.Cos(a), 0f, Mathf.Sin(a)) * 0.3f, 0.12f, 0.06f, 4);
                var anchor = On(at.x + Mathf.Cos(a + 0.5f) * 22f, at.z + Mathf.Sin(a + 0.5f) * 22f);
                k.Limb("Metal", anchor, at + Vector3.up * (h * 0.75f), 0.03f, 0.03f, 3);
            }
            for (float y = 6f; y < h; y += 7f)
            {
                float s = 2.2f * (1f - y / h) + 0.3f;
                k.Box("Metal", at + Vector3.up * y, s * 2f, 0.12f, s * 2f);
            }
            k.Lump("Lamp", top + Vector3.up * 0.6f, 0.45f, 0.45f, 0.45f);
            k.Lump("Lamp", at + Vector3.up * (h * 0.5f), 0.3f, 0.3f, 0.3f);
        }

        void Tower(Vector3 at, bool lit)
        {
            k.Cylinder("Stone", at + Vector3.down, 4f, 17f, 12);
            for (int i = 0; i < 8; i++)
            {
                float a = i * Mathf.PI * 2f / 8f;
                k.Box("Stone", at + new Vector3(Mathf.Cos(a) * 3.6f, 16f, Mathf.Sin(a) * 3.6f), 1.4f, 1.3f, 1.4f, -a * Mathf.Rad2Deg);
            }
            k.Box(lit ? "Window" : "Glass", at + new Vector3(0f, 11f, -4.02f), 0.7f, 1.8f, 0.15f);
        }

        void Stones(Vector3 at)
        {
            for (int i = 0; i < 7; i++)
            {
                float a = i * Mathf.PI * 2f / 7f, h = R(2.5f, 4.5f);
                var p = On(at.x + Mathf.Cos(a) * 7f, at.z + Mathf.Sin(a) * 7f);
                var lean = new Vector3(R(-0.4f, 0.4f), 0f, R(-0.4f, 0.4f));
                k.Limb("Stone", p + Vector3.down * 0.5f, p + Vector3.up * h + lean, R(0.6f, 0.9f), R(0.4f, 0.6f), 4);
            }
        }

        // Grey, still figures. More of them for a bigger host.
        void Hushed(Vector3 at, int people)
        {
            int n = 5 + Mathf.Min(10, people / 150);
            for (int i = 0; i < n; i++)
            {
                var p = On(at.x + R(-9f, 9f), at.z + R(-9f, 9f));
                float h = R(1.65f, 1.85f);
                Figure("Hushed", p, h);
            }
        }

        void Figure(string mat, Vector3 at, float h)
        {
            k.Limb(mat, at + new Vector3(-0.1f, 0f, 0f), at + new Vector3(-0.1f, h * 0.48f, 0f), 0.07f, 0.08f, 4);
            k.Limb(mat, at + new Vector3(0.1f, 0f, 0f), at + new Vector3(0.1f, h * 0.48f, 0f), 0.07f, 0.08f, 4);
            k.Limb(mat, at + Vector3.up * (h * 0.46f), at + Vector3.up * (h * 0.82f), 0.17f, 0.2f, 5);
            k.Limb(mat, at + new Vector3(-0.24f, h * 0.8f, 0f), at + new Vector3(-0.28f, h * 0.45f, 0f), 0.05f, 0.04f, 4);
            k.Limb(mat, at + new Vector3(0.24f, h * 0.8f, 0f), at + new Vector3(0.28f, h * 0.45f, 0f), 0.05f, 0.04f, 4);
            k.Lump(mat, at + Vector3.up * (h * 0.92f), 0.11f, 0.13f, 0.11f);
        }

        // The anomalies: silhouettes you'd know, never detail or harm. A little larger than life, so
        // they read across a square. Each turns to face the camera.
        const float A = 1.5f;
        float faceYaw;
        Vector3 V(float x, float y, float z) => Quaternion.Euler(0f, faceYaw, 0f) * new Vector3(x, y, z) * A;

        void Scp173(Vector3 at)
        {
            k.Limb("Stone173", at, at + V(0f, 1.6f, 0.12f), 0.42f * A, 0.3f * A, 6);
            k.Lump("Stone173", at + V(0f, 1.95f, -0.05f), 0.3f * A, 0.34f * A, 0.3f * A);
            k.Limb("Stone173", at + V(-0.34f, 1.45f, 0f), at + V(-0.42f, 0.55f, -0.05f), 0.09f * A, 0.07f * A, 4);
            k.Limb("Stone173", at + V(0.34f, 1.45f, 0f), at + V(0.42f, 0.55f, -0.05f), 0.09f * A, 0.07f * A, 4);
            k.Limb("Rust", at + V(0.2f, 1.3f, 0.2f), at + V(0.45f, 1.9f, 0.35f), 0.03f * A, 0.02f * A, 3);
            k.Box("PaintRed", at + V(0.06f, 1.78f, -0.31f), 0.2f * A, 0.24f * A, 0.04f * A, faceYaw);
            k.Box("PaintGreen", at + V(-0.05f, 0.9f, -0.4f), 0.5f * A, 0.08f * A, 0.04f * A, faceYaw);
        }

        // A smooth body from a distance field in the anomaly's own frame (front is -z, unscaled),
        // turned to face the camera and scaled up like the others.
        void Body(string mat, Vector3 at, Vector3 min, Vector3 max, float cell, System.Func<Vector3, float> d)
        {
            var q = Quaternion.Euler(0f, faceYaw, 0f);
            k.Field(mat, min, max, cell, d, p => at + q * (p * A), n => q * n);
        }
        static Vector3 P3(float x, float y, float z) => new Vector3(x, y, z);

        // Very tall and starved-thin, hunched, with arms that hang past its knees.
        void Scp096(Vector3 at)
        {
            Body("Pale", at, P3(-0.55f, -0.05f, -0.55f), P3(0.55f, 2.85f, 0.3f), 0.028f, p =>
            {
                float x = Mathf.Abs(p.x);   // the body is the same on both sides
                var q = new Vector3(x, p.y, p.z);
                float d = Organic.Capsule(q, P3(0.11f, 0f, 0f), P3(0.1f, 1.28f, 0f), 0.05f, 0.07f);
                d = Organic.SMin(d, Organic.Ellipsoid(p, P3(0f, 1.3f, 0f), P3(0.13f, 0.09f, 0.09f)), 0.05f);
                d = Organic.SMin(d, Organic.Capsule(p, P3(0f, 1.32f, 0f), P3(0f, 2.22f, -0.14f), 0.07f, 0.16f), 0.05f);
                d = Organic.SMin(d, Organic.Capsule(q, P3(0f, 2.2f, -0.13f), P3(0.27f, 2.17f, -0.12f), 0.07f, 0.06f), 0.05f);
                d = Organic.SMin(d, Organic.Capsule(p, P3(0f, 2.22f, -0.14f), P3(0f, 2.45f, -0.27f), 0.055f, 0.05f), 0.04f);
                d = Organic.SMin(d, Organic.Ellipsoid(p, P3(0f, 2.56f, -0.31f), P3(0.12f, 0.17f, 0.14f)), 0.04f);
                d = Organic.SMin(d, Organic.Capsule(q, P3(0.27f, 2.17f, -0.12f), P3(0.33f, 1.3f, -0.2f), 0.045f, 0.04f), 0.03f);
                d = Organic.SMin(d, Organic.Capsule(q, P3(0.33f, 1.3f, -0.2f), P3(0.37f, 0.36f, -0.26f), 0.04f, 0.033f), 0.03f);
                d = Organic.SMin(d, Organic.Capsule(q, P3(0.37f, 0.36f, -0.26f), P3(0.39f, 0.1f, -0.28f), 0.035f, 0.02f), 0.02f);
                return d + Organic.Rough(p, 9f, 0.008f);   // ribs and knuckles, just
            });
        }

        // A huge reptile, side-on: a heavy body on splayed legs, a long tail, a jaw hanging open,
        // a ridge of bone spines and two dim eyes. Rough, scarred hide.
        void Scp682(Vector3 at)
        {
            float TailZ(float x) => x > -2.3f ? 0f : x > -4.2f ? Mathf.Lerp(0f, 0.5f, (-2.3f - x) / 1.9f) : Mathf.Lerp(0.5f, 1.3f, (-4.2f - x) / 2f);
            float Shape(Vector3 p)
            {
                var side = new Vector3(p.x, p.y, Mathf.Abs(p.z));   // the legs, either side
                float d = Organic.Ellipsoid(p, P3(0f, 1.1f, 0f), P3(2.6f, 0.95f, 1.15f));
                d = Organic.SMin(d, Organic.Ellipsoid(p, P3(1.4f, 1.3f, 0f), P3(1.2f, 0.9f, 1.1f)), 0.4f);
                d = Organic.SMin(d, Organic.Capsule(p, P3(2.2f, 1.3f, 0f), P3(3.4f, 1.55f, 0f), 0.75f, 0.55f), 0.3f);
                d = Organic.SMin(d, Organic.Ellipsoid(p, P3(4.1f, 1.62f, 0f), P3(0.95f, 0.42f, 0.55f)), 0.25f);
                d = Organic.SMin(d, Organic.Capsule(p, P3(4.1f, 1.55f, 0f), P3(5.0f, 1.42f, 0f), 0.4f, 0.24f), 0.15f);
                d = Organic.SMin(d, Organic.Capsule(p, P3(3.55f, 1.12f, 0f), P3(4.75f, 0.72f, 0f), 0.33f, 0.15f), 0.08f);   // the open jaw
                d = Organic.SMin(d, Organic.Capsule(p, P3(-2.3f, 1.0f, 0f), P3(-4.2f, 0.7f, 0.5f), 0.75f, 0.45f), 0.3f);
                d = Organic.SMin(d, Organic.Capsule(p, P3(-4.2f, 0.7f, 0.5f), P3(-6.2f, 0.35f, 1.3f), 0.45f, 0.2f), 0.2f);
                d = Organic.SMin(d, Organic.Capsule(p, P3(-6.2f, 0.35f, 1.3f), P3(-7.6f, 0.2f, 2.3f), 0.2f, 0.06f), 0.1f);
                foreach (float lx in new[] { 1.6f, -1.5f })
                {
                    float o = lx > 0f ? 1f : -1f;
                    d = Organic.SMin(d, Organic.Capsule(side, P3(lx, 1.0f, 0.8f), P3(lx + 0.4f * o, 0.55f, 1.55f), 0.45f, 0.33f), 0.25f);
                    d = Organic.SMin(d, Organic.Capsule(side, P3(lx + 0.4f * o, 0.55f, 1.55f), P3(lx + 0.5f * o, 0.06f, 1.65f), 0.33f, 0.3f), 0.15f);
                    d = Organic.SMin(d, Organic.Ellipsoid(side, P3(lx + 0.75f * o, 0.06f, 1.7f), P3(0.5f, 0.13f, 0.32f)), 0.12f);
                }
                return Mathf.Max(d, -p.y - 0.02f) + Organic.Rough(p, 1.7f, 0.12f) + Organic.Rough(p, 6f, 0.03f);
            }
            Body("Hide", at, P3(-8.0f, -0.1f, -2.2f), P3(5.5f, 2.7f, 2.8f), 0.1f, Shape);
            // Spines along the back and tail, leaning back; each starts where the hide is.
            for (float x = -6.4f; x <= 3.4f; x += 0.7f)
            {
                float z = TailZ(x), y = 3f;
                while (y > 0f && Shape(P3(x, y, z)) > 0f) y -= 0.05f;
                if (y <= 0f) continue;
                float len = Mathf.Lerp(0.35f, 0.95f, Mathf.Clamp01((x + 6.4f) / 6f)) * (x > 2.4f ? 0.6f : 1f) * R(0.8f, 1.2f);
                var b = at + V(x, y - 0.12f, z);
                k.Limb("Bone", b, b + V(-0.35f * len, len, 0f), 0.13f * A * len, 0.01f, 4);
            }
            foreach (float s in new[] { -1f, 1f }) k.Lump("Eye", at + V(4.45f, 1.82f, 0.4f * s), 0.06f * A, 0.05f * A, 0.06f * A);
        }

        // A plague doctor: a long robe flaring to the ground, a short cape, gloved hands, a doctor's
        // bag, the beaked mask and a wide hat.
        void Scp049(Vector3 at)
        {
            k.Limb("Coat", at, at + V(0f, 1.7f, 0f), 0.55f * A, 0.24f * A, 10);
            k.Limb("Coat", at + V(0f, 1.25f, 0.02f), at + V(0f, 1.78f, 0.02f), 0.42f * A, 0.3f * A, 10);   // the cape
            k.Limb("Coat", at + V(-0.3f, 1.62f, 0f), at + V(-0.36f, 0.95f, -0.12f), 0.08f * A, 0.07f * A, 5);
            k.Limb("Coat", at + V(0.3f, 1.62f, 0f), at + V(0.4f, 0.95f, -0.06f), 0.08f * A, 0.07f * A, 5);
            k.Lump("Glove", at + V(-0.36f, 0.9f, -0.13f), 0.07f * A, 0.08f * A, 0.07f * A);
            k.Lump("Glove", at + V(0.4f, 0.9f, -0.07f), 0.07f * A, 0.08f * A, 0.07f * A);
            k.Box("Leather", at + V(0.42f, 0.45f, -0.05f), 0.42f * A, 0.3f * A, 0.18f * A, faceYaw);
            k.Limb("Leather", at + V(0.3f, 0.75f, -0.05f), at + V(0.42f, 0.9f, -0.06f), 0.02f * A, 0.02f * A, 3);
            k.Limb("Leather", at + V(0.54f, 0.75f, -0.05f), at + V(0.42f, 0.9f, -0.06f), 0.02f * A, 0.02f * A, 3);
            k.Lump("Coat", at + V(0f, 1.98f, 0f), 0.19f * A, 0.21f * A, 0.19f * A);
            k.Limb("Mask", at + V(0f, 1.99f, -0.12f), at + V(0.03f, 1.72f, -0.7f), 0.1f * A, 0.012f * A, 6);
            foreach (float s in new[] { -1f, 1f }) k.Lump("Glass", at + V(0.08f * s, 2.03f, -0.17f), 0.04f * A, 0.04f * A, 0.02f * A);
            k.Cylinder("Coat", at + V(0f, 2.14f, 0f), 0.46f * A, 0.04f * A, 14);
            k.Cylinder("Coat", at + V(0f, 2.16f, 0f), 0.22f * A, 0.36f * A, 12);
        }

        // An old man half-melted into his own corrosion: stooped, arms hanging long and dripping, his
        // legs running into a slick that spreads across the snow in a ragged stain.
        void Scp106(Vector3 at)
        {
            Stain(at, 2.3f * A);
            Body("Tar", at, P3(-1.05f, -0.12f, -1.05f), P3(1.05f, 1.8f, 1.05f), 0.04f, p =>
            {
                float x = Mathf.Abs(p.x);
                var q = new Vector3(x, p.y, p.z);
                float d = Organic.Capsule(p, P3(0f, 0.2f, 0.05f), P3(0f, 1.25f, -0.12f), 0.21f, 0.16f);
                d = Organic.SMin(d, Organic.Capsule(q, P3(0.14f, 1.2f, -0.1f), P3(0.24f, 1.17f, -0.1f), 0.1f, 0.08f), 0.08f);
                d = Organic.SMin(d, Organic.Ellipsoid(p, P3(0f, 1.47f, -0.22f), P3(0.14f, 0.17f, 0.15f)), 0.08f);
                d = Organic.SMin(d, Organic.Capsule(q, P3(0.24f, 1.15f, -0.1f), P3(0.36f, 0.75f, -0.26f), 0.07f, 0.06f), 0.05f);
                d = Organic.SMin(d, Organic.Capsule(q, P3(0.36f, 0.75f, -0.26f), P3(0.43f, 0.42f, -0.4f), 0.06f, 0.05f), 0.04f);
                d = Organic.SMin(d, Organic.Capsule(q, P3(0.43f, 0.42f, -0.4f), P3(0.45f, 0.02f, -0.43f), 0.035f, 0.06f), 0.05f);   // a drip to the ground
                d = Organic.SMin(d, Organic.Capsule(q, P3(0.1f, 0.6f, 0.02f), P3(0.14f, 0f, 0.06f), 0.1f, 0.13f), 0.08f);
                d = Organic.SMin(d, Organic.Ellipsoid(p, P3(0f, 0f, 0f), P3(0.85f, 0.09f, 0.75f)), 0.3f);   // the slick
                d = Mathf.Max(d, -p.y - 0.03f);
                return d + Organic.Rough(p, 7f, 0.035f) + Organic.Rough(p, 18f, 0.01f);
            });
        }

        // A ragged black stain on the snow, its edge broken up by noise.
        void Stain(Vector3 at, float r)
        {
            const int n = 40;
            var c = at + Vector3.up * 0.06f;
            for (int i = 0; i < n; i++)
            {
                Vector3 Edge(int j)
                {
                    float a = j * Mathf.PI * 2f / n;
                    float rr = r * (0.7f + 0.55f * Organic.Noise(new Vector3(Mathf.Cos(a) * 2.2f, Mathf.Sin(a) * 2.2f, at.x * 0.01f)));
                    var e = new Vector3(c.x + Mathf.Cos(a) * rr, 0f, c.z + Mathf.Sin(a) * rr);
                    e.y = g.Height(e.x, e.z) + 0.06f;
                    return e;
                }
                k.Tri("Stain", c, Edge(i), Edge(i + 1), c - Vector3.up);
            }
        }

        // A warm, wobbling blob of orange jelly, settled on the snow, with a smaller lump on top.
        void Scp999(Vector3 at)
        {
            Body("Jelly", at + Vector3.down * 0.15f, P3(-1.1f, -0.05f, -1.0f), P3(1.3f, 1.35f, 1.0f), 0.035f, p =>
            {
                float d = Organic.Ellipsoid(p, P3(0f, 0.4f, 0f), P3(1.0f, 0.6f, 0.9f));   // wide at the base, so it sits
                d = Organic.SMin(d, Organic.Ellipsoid(p, P3(0.3f, 0.88f, -0.08f), P3(0.45f, 0.38f, 0.42f)), 0.25f);
                d = Organic.SMin(d, Organic.Ellipsoid(p, P3(-0.45f, 0.22f, 0.35f), P3(0.5f, 0.28f, 0.45f)), 0.2f);
                d = Organic.SMin(d, Organic.Ellipsoid(p, P3(0.55f, 0.15f, -0.55f), P3(0.35f, 0.18f, 0.3f)), 0.2f);
                return Mathf.Max(d, -p.y) + Organic.Rough(p, 3f, 0.03f);
            });
        }
    }
}
