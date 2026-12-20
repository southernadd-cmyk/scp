// Shapes for living things, as distance fields: each function says how far a point is outside a
// shape (negative inside). Joined with a smooth minimum, they melt into one another like clay, and
// MeshKit.Field turns the result into a smooth mesh. Noise roughens the surface: hide, rot, jelly.
using UnityEngine;

namespace Unremembered
{
    public static class Organic
    {
        // A tube from a to b whose radius tapers from ra to rb, with round ends.
        public static float Capsule(Vector3 p, Vector3 a, Vector3 b, float ra, float rb)
        {
            var ab = b - a;
            float h = Mathf.Clamp01(Vector3.Dot(p - a, ab) / Vector3.Dot(ab, ab));
            return (p - a - ab * h).magnitude - Mathf.Lerp(ra, rb, h);
        }

        // An ellipsoid with radii r (a close estimate, good enough for blending).
        public static float Ellipsoid(Vector3 p, Vector3 c, Vector3 r)
        {
            var q = new Vector3((p.x - c.x) / r.x, (p.y - c.y) / r.y, (p.z - c.z) / r.z);
            return (q.magnitude - 1f) * Mathf.Min(r.x, Mathf.Min(r.y, r.z));
        }

        // Union with a soft seam k wide.
        public static float SMin(float a, float b, float k)
        {
            float h = Mathf.Clamp01(0.5f + 0.5f * (b - a) / k);
            return Mathf.Lerp(b, a, h) - k * h * (1f - h);
        }

        // Smooth value noise in 0..1, the same for the same point every time.
        public static float Noise(Vector3 p)
        {
            int x = Mathf.FloorToInt(p.x), y = Mathf.FloorToInt(p.y), z = Mathf.FloorToInt(p.z);
            float fx = S(p.x - x), fy = S(p.y - y), fz = S(p.z - z);
            float L(int i, int j, int k) => Hash(x + i, y + j, z + k);
            float a = Mathf.Lerp(Mathf.Lerp(L(0, 0, 0), L(1, 0, 0), fx), Mathf.Lerp(L(0, 1, 0), L(1, 1, 0), fx), fy);
            float b = Mathf.Lerp(Mathf.Lerp(L(0, 0, 1), L(1, 0, 1), fx), Mathf.Lerp(L(0, 1, 1), L(1, 1, 1), fx), fy);
            return Mathf.Lerp(a, b, fz);
        }

        // Two octaves of noise, centred on zero: about -amp to +amp.
        public static float Rough(Vector3 p, float scale, float amp)
            => ((Noise(p * scale) - 0.5f) * 1.4f + (Noise(p * scale * 2.7f + Vector3.one * 7.3f) - 0.5f) * 0.6f) * amp;

        static float S(float t) => t * t * (3f - 2f * t);
        static float Hash(int x, int y, int z)
        {
            unchecked
            {
                uint h = (uint)(x * 374761393 + y * 668265263 + z * 2147483647);
                h = (h ^ (h >> 13)) * 1274126177u;
                return ((h ^ (h >> 16)) & 0xffffff) / 16777215f;
            }
        }
    }
}
