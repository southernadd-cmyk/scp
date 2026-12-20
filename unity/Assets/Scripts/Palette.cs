// Every material the view uses, in one list. The build script (Assets/Editor/BuildScript.cs) turns
// each one into a material asset under Resources/Materials, so Unity keeps its shader in the build;
// the view loads them by name at runtime.
using UnityEngine;

namespace Unremembered
{
    public struct Paint
    {
        public string name;
        public bool unlit;
        public Color color;
        public float smooth;
        public float metal;
        public Color glow;

        public Paint(string name, float r, float g, float b, float smooth = 0.2f, float metal = 0f)
        {
            this.name = name;
            unlit = false;
            color = new Color(r, g, b, 1f);
            this.smooth = smooth;
            this.metal = metal;
            glow = Color.black;
        }

        // Light that comes from the surface itself: lit windows, lamps. Values above 1 bloom.
        public Paint Glow(float r, float g, float b) { var p = this; p.glow = new Color(r, g, b, 1f); return p; }
        public Paint Unlit() { var p = this; p.unlit = true; return p; }
    }

    public static class Palette
    {
        public const string Folder = "Materials";   // under Assets/Resources
        public const string Sky = "Sky";            // the procedural sky, made separately

        public static readonly Paint[] All =
        {
            // The land.
            new Paint("Snow", 0.9f, 0.92f, 0.95f, 0.32f),
            new Paint("Rock", 0.46f, 0.47f, 0.49f, 0.12f),
            new Paint("Ice", 0.66f, 0.77f, 0.86f, 0.88f),
            new Paint("Needles", 0.09f, 0.17f, 0.13f, 0.08f),
            new Paint("Bark", 0.22f, 0.16f, 0.12f, 0.08f),
            // Buildings.
            new Paint("Concrete", 0.48f, 0.48f, 0.46f, 0.18f),
            new Paint("Wall", 0.42f, 0.38f, 0.33f, 0.12f),
            new Paint("Stone", 0.4f, 0.39f, 0.36f, 0.1f),
            new Paint("Roof", 0.16f, 0.16f, 0.18f, 0.3f),
            new Paint("Metal", 0.3f, 0.31f, 0.33f, 0.45f, 0.6f),
            new Paint("Glass", 0.04f, 0.05f, 0.06f, 0.9f),
            // Lights are unlit, with colours above 1 so they bloom.
            new Paint("Window", 2.6f, 1.75f, 0.85f).Unlit(),
            new Paint("Lamp", 4f, 0.25f, 0.15f).Unlit(),
            new Paint("Flood", 3f, 2.9f, 2.6f).Unlit(),
            // The Hushed.
            new Paint("Hushed", 0.46f, 0.48f, 0.5f, 0.1f),
            // The anomalies.
            new Paint("Stone173", 0.6f, 0.56f, 0.48f, 0.15f),
            new Paint("PaintRed", 0.45f, 0.12f, 0.08f, 0.35f),
            new Paint("PaintGreen", 0.16f, 0.38f, 0.2f, 0.35f),
            new Paint("Rust", 0.32f, 0.18f, 0.1f, 0.3f, 0.4f),
            new Paint("Pale", 0.9f, 0.89f, 0.85f, 0.25f),
            new Paint("Hide", 0.18f, 0.2f, 0.14f, 0.35f),
            new Paint("Bone", 0.62f, 0.58f, 0.47f, 0.3f),
            new Paint("Coat", 0.05f, 0.05f, 0.06f, 0.35f),
            new Paint("Mask", 0.84f, 0.8f, 0.7f, 0.45f),
            new Paint("Tar", 0.04f, 0.03f, 0.02f, 0.75f),
            new Paint("Stain", 0.02f, 0.015f, 0.01f, 0.92f),
            new Paint("Jelly", 1f, 0.5f, 0.1f, 0.9f).Glow(0.35f, 0.12f, 0f),
            // High contrast: white shapes, grey ground, black sky.
            new Paint("HCWhite", 1f, 1f, 1f).Unlit(),
            new Paint("HCGround", 0.32f, 0.32f, 0.32f, 0f),
        };

        // In high contrast, the land is grey and everything on it is white.
        public static bool IsLand(string name) => name == "Snow" || name == "Rock" || name == "Ice";
    }
}
