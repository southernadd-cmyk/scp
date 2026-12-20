// The only way in and out of Unity. The page owns the game, the menus and all input; Unity only draws
// what the page sends it. Input stays with the page: Unity never captures the keyboard.
using System;
using System.Runtime.InteropServices;
using UnityEngine;

namespace Unremembered
{
    // What the page sends, as JSON. These match ReachWords.viewFeatures in js/rules/describe.js.
    [Serializable]
    public class Feature
    {
        public string kind;   // moor terrain, a place kind, "hushed", or an anomaly such as "scp173"
        public float dist;    // squares away
        public float x;       // -1 (left edge of the view) to 1 (right edge)
    }

    [Serializable]
    public class ViewState
    {
        public Feature[] features;
        public float hour;     // 0 (dawn) to 8 (dusk)
        public float quiet;    // 0 to 1
        public bool contrast;  // high contrast
    }

    public class Bridge : MonoBehaviour
    {
#if UNITY_WEBGL && !UNITY_EDITOR
        [DllImport("__Internal")] static extern void UnrememberedReady();
        [DllImport("__Internal")] static extern void UnrememberedError(string message);
#else
        static void UnrememberedReady() { }
        static void UnrememberedError(string message) { Debug.LogError(message); }
#endif

        Landscape land;

        void Awake()
        {
#if UNITY_WEBGL && !UNITY_EDITOR
            // Space and Enter belong to the switch scanner on the page.
            WebGLInput.captureAllKeyboardInput = false;
#endif
            // The scene is still between turns, so a low frame rate saves battery on tablets.
            QualitySettings.vSyncCount = 0;
            Application.targetFrameRate = 15;
            land = gameObject.AddComponent<Landscape>();
        }

        void Start()
        {
            UnrememberedReady();
        }

        // From the page: unityInstance.SendMessage('Bridge', 'SetView', json)
        public void SetView(string json)
        {
            try
            {
                land.Show(JsonUtility.FromJson<ViewState>(json));
            }
            catch (Exception e)
            {
                UnrememberedError(e.Message);
            }
        }
    }
}
