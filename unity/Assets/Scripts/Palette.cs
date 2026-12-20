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
        public string texture;   // a Poly Haven texture in Assets/Textures: <name>_diff.jpg and <name>_nor.jpg
        public float tile;       // repeats per 4 metres

        public Paint(string name, float r, float g, float b, float smooth = 0.2f, float metal = 0f)
        {
            this.name = name;
            unlit = false;
            color = new Color(r, g, b, 1f);
            this.smooth = smooth;
            this.metal = metal;
            glow = Color.black;
            texture = null;
            tile = 1f;
        }

        // Light that comes from the surface itself: lit windows, lamps. Values above 1 bloom.
        public Paint Glow(float r, float g, float b) { var p = this; p.glow = new Color(r, g, b, 1f); return p; }
        public Paint Unlit() { var p = this; p.unlit = true; return p; }
        public Paint Tex(string name, float repeats = 1f) { var p = this; p.texture = name; p.tile = repeats; return p; }
    }

    public static class Palette
    {
        public const string Folder = "Materials";   // under Assets/Resources
        public const string Sky = "Sky";            // the photographed sky, made separately
        public const string SkyTexture = "snow_field_2k.hdr";

        public static readonly Paint[] All =
        {
            // The land.
            new Paint("Snow", 0.97f, 0.98f, 1f, 0.3f).Tex("snow_02", 1f),
            new Paint("Rock", 0.86f, 0.88f, 0.92f, 0.15f).Tex("rock_face_03", 0.5f),   // the photo, made grey
            new Paint("Ice", 0.66f, 0.77f, 0.86f, 0.88f),
            new Paint("Needles", 0.09f, 0.17f, 0.13f, 0.08f),
            new Paint("Bark", 0.9f, 0.85f, 0.8f, 0.08f).Tex("pine_bark", 2f),
            new Paint("Grass", 0.58f, 0.5f, 0.32f, 0.05f),
            // Buildings.
            new Paint("Concrete", 0.9f, 0.9f, 0.9f, 0.18f).Tex("concrete_wall_003", 1.2f),   // made grey and even
            new Paint("Wall", 0.98f, 0.9f, 0.78f, 0.12f).Tex("concrete_wall_003", 1.5f),   // warmed for houses
            new Paint("Stone", 0.85f, 0.83f, 0.8f, 0.1f).Tex("stone_brick_wall_001", 1.5f),
            new Paint("Roof", 0.7f, 0.7f, 0.74f, 0.3f).Tex("roof_slates_03", 1.5f),
            new Paint("Metal", 0.75f, 0.76f, 0.78f, 0.45f, 0.5f).Tex("metal_plate", 2f),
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
            new Paint("Eye", 1.6f, 0.9f, 0.2f).Unlit(),
            new Paint("Glove", 0.1f, 0.09f, 0.08f, 0.5f),
            new Paint("Leather", 0.22f, 0.13f, 0.08f, 0.4f),
            new Paint("Sign", 2.2f, 2.2f, 2.1f).Unlit(),
            // High contrast: white shapes, grey ground, black sky.
            new Paint("HCWhite", 1f, 1f, 1f).Unlit(),
            new Paint("HCGround", 0.32f, 0.32f, 0.32f, 0f),
        };

        // In high contrast, the land is grey and everything on it is white.
        public static bool IsLand(string name) => name == "Snow" || name == "Rock" || name == "Ice";
    }
}
