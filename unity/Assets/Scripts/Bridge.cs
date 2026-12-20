// The only way in and out of Unity. The page owns the game, the menus and all input; Unity only draws
// what the page sends it. Input stays with the page: Unity never captures the keyboard.
using System;
using System.Runtime.InteropServices;
using UnityEngine;

namespace Unremembered
{
    // What the page sends, as JSON: see drawView in js/game.js and worldView in js/rules/describe.js.
    [Serializable]
    public class Thing
    {
        public string kind;   // a place kind, "hushed", or an anomaly such as "scp173"
        public int x, y;      // map square
        public string held;   // for places: "hushed" if the Hushed hold it
        public int people;    // for the Hushed: how many
    }

    [Serializable]
    public class World
    {
        public int x, y, facing, radius;   // the player's square and facing (0 north, clockwise)
        public string cells;               // terrain letters, row by row from the north-west corner
        public Thing[] things;
    }

    [Serializable]
    public class ViewState
    {
        public World world;
        public float hour;      // 0 (dawn) to 8 (dusk)
        public float quiet;     // 0 to 1
        public bool contrast;   // high contrast
        public string quality;  // "high" or "standard"
        public bool motion;     // false when motion is reduced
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
            // Landscape sets the frame rate: smooth while the camera moves, calm while it's still.
            QualitySettings.vSyncCount = 0;
            Application.targetFrameRate = 20;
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
