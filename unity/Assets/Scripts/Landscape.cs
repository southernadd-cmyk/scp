// The view: builds the land and everything on it from what the page sends, lights it, and moves the
// camera. Rebuilt on every message; it's small enough that this takes a few milliseconds.
using System.Collections.Generic;
using UnityEngine;

namespace Unremembered
{
    public class Landscape : MonoBehaviour
    {
        const float HorizontalFov = 72f;   // degrees across the screen, whatever its shape

        Camera cam;
        Look look;
        Rig rig;
        MeshKit kit;
        Scenery scenery;
        readonly Ground ground = new Ground();
        readonly Dictionary<string, Material> materials = new Dictionary<string, Material>();
        bool contrast;

        void Awake()
        {
            cam = new GameObject("Camera").AddComponent<Camera>();
            cam.nearClipPlane = 0.3f;
            cam.farClipPlane = 6000f;
            look = new Look(cam);
            rig = new Rig(cam, ground);
            kit = new MeshKit(transform, Material);
            scenery = new Scenery(kit, ground);
        }

        void Update()
        {
            float aspect = Mathf.Max(0.3f, cam.aspect);
            float half = HorizontalFov * 0.5f * Mathf.Deg2Rad;
            cam.fieldOfView = Mathf.Clamp(2f * Mathf.Atan(Mathf.Tan(half) / aspect) * Mathf.Rad2Deg, 30f, 100f);
            rig.Tick();
            // Smooth while gliding; a calm rate while the picture is still, to spare the battery.
            Application.targetFrameRate = rig.Moving ? 60 : 20;
        }

        Material Material(string name)
        {
            if (contrast) name = Palette.IsLand(name) ? "HCGround" : "HCWhite";
            if (!materials.TryGetValue(name, out var m))
            {
                m = Resources.Load<Material>(Palette.Folder + "/" + name);
                if (m == null) Debug.LogWarning("No material " + name);
                materials[name] = m;
            }
            return m;
        }

        public void Show(ViewState v)
        {
            if (v.world == null) return;
            contrast = v.contrast;
            bool high = v.quality != "standard";
            look.Apply(v.hour, v.quiet, v.contrast, high);
            ground.Set(v.world);
            // At a place, stand well back so it can be seen whole.
            float back = Scenery.HasPlace(v.world, v.world.x, v.world.y) ? Scenery.BackAtPlace : Scenery.CameraBack;
            var eye = Rig.Spot(v.world.x, v.world.y, v.world.facing, back);
            kit.Begin();
            ground.Build(kit);
            scenery.Build(v.world, eye);
            kit.Apply();
            rig.Go(eye, v.world.facing, v.motion && !v.contrast);
        }
    }
}
