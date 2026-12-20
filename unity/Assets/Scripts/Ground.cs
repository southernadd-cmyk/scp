// The land: a smooth height field built from the map's squares around the player. Heights depend
// only on map coordinates, so the same hill is the same shape from every square, and moving never
// changes what's already there.
using UnityEngine;

namespace Unremembered
{
    public class Ground
    {
        public const float Square = 30f;   // metres per map square
        const int Skirt = 6;               // extra squares of land beyond what the page sends
        const int PerSquare = 3;           // ground vertices per square, each way
        public const float IceLevel = -0.6f;

        char[] cells = new char[0];
        int cx, cy, radius, size;

        public int CentreX => cx;
        public int CentreY => cy;

        public void Set(World w)
        {
            cx = w.x; cy = w.y; radius = w.radius; size = radius * 2 + 1;
            cells = (w.cells ?? "").PadRight(size * size, 'm').ToCharArray();
        }

        // Map square to world position (its centre, at sea level). North is +z.
        public static Vector3 World(float mx, float my) => new Vector3(mx * Square, 0f, -my * Square);

        // The terrain letter for a map square; squares beyond what was sent repeat the nearest edge.
        public char Cell(int mx, int my)
        {
            if (size == 0) return 'm';
            int i = Mathf.Clamp(mx - (cx - radius), 0, size - 1);
            int j = Mathf.Clamp(my - (cy - radius), 0, size - 1);
            return cells[j * size + i];
        }

        public bool Sent(int mx, int my) => Mathf.Abs(mx - cx) <= radius && Mathf.Abs(my - cy) <= radius;

        public static float Hash(int x, int y, int k)
        {
            float s = Mathf.Sin(x * 127.1f + y * 311.7f + k * 74.7f) * 43758.5453f;
            return s - Mathf.Floor(s);
        }

        // The height each kind of square pulls the land towards.
        float CellHeight(int mx, int my)
        {
            float r = Hash(mx, my, 1);
            switch (Cell(mx, my))
            {
                case 'f': return 6f + r * 5f;
                case 'F': return 1f + r * 2.5f;
                case 'M': return 32f + r * 26f;
                case 'l': return -3.2f;
                default: return r * 1.5f;
            }
        }

        static float Smooth(float t) => t * t * (3f - 2f * t);

        // Height at a world position.
        public float Height(float wx, float wz)
        {
            float gx = wx / Square, gy = -wz / Square;
            int x0 = Mathf.FloorToInt(gx), y0 = Mathf.FloorToInt(gy);
            float fx = Smooth(gx - x0), fy = Smooth(gy - y0);
            float Mix(float a, float b, float c, float d) => Mathf.Lerp(Mathf.Lerp(a, b, fx), Mathf.Lerp(c, d, fx), fy);

            float h = Mix(CellHeight(x0, y0), CellHeight(x0 + 1, y0), CellHeight(x0, y0 + 1), CellHeight(x0 + 1, y0 + 1));
            float M(int x, int y) => Cell(x, y) == 'M' ? 1f : 0f;
            float L(int x, int y) => Cell(x, y) == 'l' ? 1f : 0f;
            float mountain = Mix(M(x0, y0), M(x0 + 1, y0), M(x0, y0 + 1), M(x0 + 1, y0 + 1));
            float lake = Mix(L(x0, y0), L(x0 + 1, y0), L(x0, y0 + 1), L(x0 + 1, y0 + 1));

            // Rolling detail everywhere, sharp ridges on the mountains, and flat ice on the lakes.
            h += (Mathf.PerlinNoise(wx * 0.011f + 300f, wz * 0.011f + 300f) - 0.5f) * 4f;
            h += (Mathf.PerlinNoise(wx * 0.05f + 50f, wz * 0.05f + 50f) - 0.5f) * 1.2f;
            float ridge = 1f - Mathf.Abs(Mathf.PerlinNoise(wx * 0.018f + 900f, wz * 0.018f + 900f) * 2f - 1f);
            h += mountain * ridge * ridge * 22f;
            h = Mathf.Lerp(h, -3.2f, Smooth(Mathf.Clamp01(lake * 1.6f - 0.3f)));

            // Towards the far edge, settle down to the plain the distant mountains stand on.
            float edge = Mathf.Max(Mathf.Abs(gx - cx), Mathf.Abs(gy - cy));
            float fade = Mathf.Clamp01((edge - (radius + Skirt - 3)) / 3f);
            return Mathf.Lerp(h, -1.5f, Smooth(fade));
        }

        public Vector3 Normal(float wx, float wz)
        {
            const float e = 2f;
            float dx = Height(wx + e, wz) - Height(wx - e, wz);
            float dz = Height(wx, wz + e) - Height(wx, wz - e);
            return new Vector3(-dx, 2f * e, -dz).normalized;
        }

        // Builds the land: snow, with rock where it's steep, and ice on the lakes.
        public void Build(MeshKit kit)
        {
            int reach = radius + Skirt;
            float step = Square / PerSquare;
            var origin = World(cx - reach - 0.5f, cy + reach + 0.5f);   // the south-west corner
            int n = (reach * 2 + 1) * PerSquare;
            var pos = new Vector3[n + 1, n + 1];
            var nor = new Vector3[n + 1, n + 1];
            for (int j = 0; j <= n; j++)
                for (int i = 0; i <= n; i++)
                {
                    float wx = origin.x + i * step, wz = origin.z + j * step;
                    pos[i, j] = new Vector3(wx, Height(wx, wz), wz);
                    nor[i, j] = Normal(wx, wz);
                }
            for (int j = 0; j < n; j++)
                for (int i = 0; i < n; i++)
                {
                    float upness = (nor[i, j].y + nor[i + 1, j].y + nor[i, j + 1].y + nor[i + 1, j + 1].y) / 4f;
                    string mat = upness < 0.78f ? "Rock" : "Snow";
                    int a = kit.Vert(mat, pos[i, j], nor[i, j]);
                    int b = kit.Vert(mat, pos[i + 1, j], nor[i + 1, j]);
                    int c = kit.Vert(mat, pos[i + 1, j + 1], nor[i + 1, j + 1]);
                    int d = kit.Vert(mat, pos[i, j + 1], nor[i, j + 1]);
                    // Clockwise seen from above, so the ground faces up.
                    kit.Index(mat, a, d, c);
                    kit.Index(mat, a, c, b);
                }

            // Ice over each lake square; the land rising above it makes the shore.
            for (int my = cy - reach; my <= cy + reach; my++)
                for (int mx = cx - reach; mx <= cx + reach; mx++)
                {
                    if (Cell(mx, my) != 'l') continue;
                    var c = World(mx, my) + Vector3.up * IceLevel;
                    float h = Square * 0.5f;
                    kit.Flat("Ice", c + new Vector3(-h, 0, -h), c + new Vector3(-h, 0, h), c + new Vector3(h, 0, h), c + new Vector3(h, 0, -h));
                }

            // A plain beyond, and a ring of distant mountains, so the edge of the land never shows.
            var middle = World(cx, cy);
            float far = reach * Square;
            for (int k = 0; k < 48; k++)
            {
                float a0 = k * Mathf.PI * 2f / 48f, a1 = (k + 1) * Mathf.PI * 2f / 48f;
                var i0 = middle + new Vector3(Mathf.Cos(a0), 0f, Mathf.Sin(a0)) * (far * 0.7f) + Vector3.up * -1.6f;
                var i1 = middle + new Vector3(Mathf.Cos(a1), 0f, Mathf.Sin(a1)) * (far * 0.7f) + Vector3.up * -1.6f;
                var o0 = middle + new Vector3(Mathf.Cos(a0), 0f, Mathf.Sin(a0)) * 5000f + Vector3.up * -1.6f;
                var o1 = middle + new Vector3(Mathf.Cos(a1), 0f, Mathf.Sin(a1)) * 5000f + Vector3.up * -1.6f;
                kit.Flat("Snow", i0, o0, o1, i1);
            }
            for (int k = 0; k < 30; k++)
            {
                // Fixed to the world's directions, not the player's, so they stay put when turning.
                float a = (k + Hash(k, 7, 3) * 0.6f) * Mathf.PI * 2f / 30f;
                float dist = 1500f + Hash(k, 8, 3) * 600f;
                float h = 160f + Hash(k, 9, 3) * 220f, r = h * (1.1f + Hash(k, 10, 3) * 0.6f);
                var foot = middle + new Vector3(Mathf.Cos(a), 0f, Mathf.Sin(a)) * dist + Vector3.up * -2f;
                kit.Cone("Rock", foot, r, h, 7);
                kit.Cone("Snow", foot + Vector3.up * (h * 0.58f), r * 0.43f, h * 0.43f, 7);
            }
        }
    }
}
