// The light and the mood: the sun's path through the short winter day, the sky, the fog, and the
// colour grading. The Quiet drains colour as well as thickening the fog. High contrast switches all of
// it off: a black sky, grey ground, white shapes.
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace Unremembered
{
    public class Look
    {
        readonly Camera cam;
        readonly Light sun;
        readonly Material sky;
        readonly Bloom bloom;
        readonly ColorAdjustments grade;
        readonly WhiteBalance balance;
        readonly Vignette vignette;
        readonly FilmGrain grain;

        public Look(Camera camera)
        {
            cam = camera;
            sun = new GameObject("Sun").AddComponent<Light>();
            sun.type = LightType.Directional;
            sun.shadowStrength = 0.82f;
            sun.shadowBias = 0.6f;
            sun.shadowNormalBias = 0.5f;
            RenderSettings.sun = sun;

            sky = Resources.Load<Material>(Palette.Folder + "/" + Palette.Sky);
            if (sky != null) sky = new Material(sky);   // a copy, so its colours can change freely
            RenderSettings.skybox = sky;
            RenderSettings.ambientMode = AmbientMode.Trilight;
            RenderSettings.fogMode = FogMode.ExponentialSquared;

            var volume = new GameObject("Grading").AddComponent<Volume>();
            volume.isGlobal = true;
            var profile = ScriptableObject.CreateInstance<VolumeProfile>();
            volume.sharedProfile = profile;
            profile.Add<Tonemapping>(true).mode.Override(TonemappingMode.ACES);
            bloom = profile.Add<Bloom>(true);
            bloom.threshold.Override(1.0f);
            bloom.scatter.Override(0.72f);
            grade = profile.Add<ColorAdjustments>(true);
            balance = profile.Add<WhiteBalance>(true);
            vignette = profile.Add<Vignette>(true);
            vignette.smoothness.Override(0.45f);
            grain = profile.Add<FilmGrain>(true);
            grain.type.Override(FilmGrainLookup.Thin1);
            grain.response.Override(0.8f);
        }

        // hour: 0 (dawn) to 8 (dusk). quiet: 0 to 1.
        public void Apply(float hour, float quiet, bool contrast, bool high)
        {
            float t = Mathf.Clamp01(hour / 8f), arc = Mathf.Sin(Mathf.PI * t);
            // Already light at dawn, brightest at midday, dimming towards dusk; as in js/view2d.js.
            float light = t <= 0.5f ? 0.55f + 0.45f * arc : 0.3f + 0.7f * arc;
            float warm = 1f - arc;    // how near to sunrise or sunset

            var data = cam.GetUniversalAdditionalCameraData();
            if (contrast)
            {
                cam.clearFlags = CameraClearFlags.SolidColor;
                cam.backgroundColor = Color.black;
                RenderSettings.fog = false;
                RenderSettings.ambientMode = AmbientMode.Flat;
                RenderSettings.ambientLight = new Color(0.55f, 0.55f, 0.55f);
                sun.color = Color.white;
                sun.intensity = 0.9f;
                sun.shadows = LightShadows.None;
                sun.transform.rotation = Quaternion.Euler(50f, 150f, 0f);
                data.renderPostProcessing = false;
                data.renderShadows = false;
                return;
            }

            // A low winter sun from the south-east, round to the south-west. The light points away
            // from the sun, so its direction is the sun's bearing turned half way round.
            float elevation = 5f + 27f * arc, bearing = Mathf.Lerp(120f, 240f, t);
            sun.transform.rotation = Quaternion.Euler(elevation, bearing + 180f, 0f);
            sun.color = Color.Lerp(new Color(1f, 0.96f, 0.9f), new Color(1f, 0.66f, 0.42f), warm * 0.85f);
            sun.intensity = Mathf.Lerp(0.5f, 1.35f, light) * (1f - quiet * 0.45f);
            sun.shadows = high ? LightShadows.Soft : LightShadows.None;
            data.renderShadows = high;

            cam.clearFlags = CameraClearFlags.Skybox;
            if (sky != null)
            {
                sky.SetFloat("_AtmosphereThickness", Mathf.Lerp(0.85f, 1.55f, warm));
                sky.SetColor("_SkyTint", Color.Lerp(new Color(0.46f, 0.52f, 0.62f), new Color(0.6f, 0.6f, 0.62f), quiet));
                sky.SetColor("_GroundColor", new Color(0.62f, 0.64f, 0.68f));
                sky.SetFloat("_Exposure", Mathf.Lerp(0.75f, 1.3f, light) * (1f - quiet * 0.3f));
                sky.SetFloat("_SunSize", 0.035f);
            }

            // Light from the sky above, the horizon, and the snow underfoot.
            RenderSettings.ambientMode = AmbientMode.Trilight;
            RenderSettings.ambientSkyColor = Color.Lerp(new Color(0.18f, 0.22f, 0.32f), new Color(0.42f, 0.5f, 0.64f), light);
            RenderSettings.ambientEquatorColor = Color.Lerp(new Color(0.2f, 0.18f, 0.22f), new Color(0.5f, 0.5f, 0.54f), light) + new Color(0.12f, 0.06f, 0f) * warm;
            RenderSettings.ambientGroundColor = Color.Lerp(new Color(0.22f, 0.23f, 0.27f), new Color(0.58f, 0.6f, 0.64f), light);

            // Haze, and the Quiet: a grey fog that thickens where the Quiet is strong.
            var haze = Color.Lerp(new Color(0.36f, 0.36f, 0.44f), new Color(0.72f, 0.77f, 0.85f), light);
            haze = Color.Lerp(haze, new Color(0.86f, 0.62f, 0.5f) * Mathf.Lerp(0.6f, 1f, light), warm * 0.45f);
            RenderSettings.fog = true;
            RenderSettings.fogColor = Color.Lerp(haze, new Color(0.64f, 0.65f, 0.67f) * Mathf.Lerp(0.6f, 1f, light), quiet);
            RenderSettings.fogDensity = 0.0007f + quiet * quiet * 0.011f;

            data.renderPostProcessing = true;
            data.antialiasing = high ? AntialiasingMode.SubpixelMorphologicalAntiAliasing : AntialiasingMode.FastApproximateAntialiasing;
            bloom.intensity.Override(high ? 0.75f : 0.4f);
            grade.postExposure.Override(0.4f);
            grade.contrast.Override(14f);
            grade.saturation.Override(-8f - quiet * 70f);
            balance.temperature.Override(Mathf.Lerp(-12f, 18f, warm) * (1f - quiet));
            balance.tint.Override(4f);
            vignette.intensity.Override(0.26f + quiet * 0.14f);
            grain.intensity.Override(high ? 0.18f + quiet * 0.2f : 0f);
        }
    }
}
