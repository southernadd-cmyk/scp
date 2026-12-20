// Builds the WebGL view on GitHub (see .github/workflows/unity.yml). Nobody opens this project in the
// Unity editor, so everything a person would normally set up by hand is done here, in code: the scene,
// the player settings, and switching Unity's audio off.
using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;

namespace Unremembered
{
    public static class BuildScript
    {
        const string ScenePath = "Assets/Scenes/View.unity";

        public static void BuildWebGL()
        {
            try
            {
                MakeScene();
                Configure();
                // Output: <repo>/build/unremembered/Build/unremembered.*
                string output = Path.GetFullPath(Path.Combine(Application.dataPath, "..", "..", "build", "unremembered"));
                var report = BuildPipeline.BuildPlayer(new BuildPlayerOptions
                {
                    scenes = new[] { ScenePath },
                    locationPathName = output,
                    target = BuildTarget.WebGL,
                    options = BuildOptions.None,
                });
                Debug.Log("Build result: " + report.summary.result + ", " + report.summary.totalSize + " bytes, to " + output);
                EditorApplication.Exit(report.summary.result == BuildResult.Succeeded ? 0 : 1);
            }
            catch (Exception e)
            {
                Debug.LogError("Build failed: " + e);
                EditorApplication.Exit(1);
            }
        }

        // One empty scene with the Bridge in it. The Bridge makes the camera and the landscape itself.
        static void MakeScene()
        {
            Directory.CreateDirectory(Path.Combine(Application.dataPath, "Scenes"));
            var scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);
            new GameObject("Bridge").AddComponent<Bridge>();
            // Fog is saved on, so Unity keeps the fog shader variant the Quiet needs.
            RenderSettings.fog = true;
            RenderSettings.fogMode = FogMode.ExponentialSquared;
            RenderSettings.ambientMode = UnityEngine.Rendering.AmbientMode.Flat;
            EditorSceneManager.SaveScene(scene, ScenePath);
            EditorBuildSettings.scenes = new[] { new EditorBuildSettingsScene(ScenePath, true) };
        }

        static void Configure()
        {
            PlayerSettings.companyName = "Unremembered";
            PlayerSettings.productName = "SCP: Unremembered";
            PlayerSettings.SplashScreen.show = false;
            PlayerSettings.runInBackground = false;
            // GitHub Pages can't serve pre-compressed files, so Unity's loader unpacks them itself.
            PlayerSettings.WebGL.compressionFormat = WebGLCompressionFormat.Gzip;
            PlayerSettings.WebGL.decompressionFallback = true;
            PlayerSettings.WebGL.dataCaching = true;
            PlayerSettings.WebGL.exceptionSupport = WebGLExceptionSupport.None;
            PlayerSettings.WebGL.nameFilesAsHashes = false;
            PlayerSettings.stripEngineCode = true;
            DisableAudio();
            AssetDatabase.SaveAssets();
        }

        // Unity's Web Audio can crash the hub's Electron app, so the game's sound is plain HTML audio and
        // Unity's own audio is switched off ("Disable Unity Audio" in Project Settings).
        static void DisableAudio()
        {
            var assets = AssetDatabase.LoadAllAssetsAtPath("ProjectSettings/AudioManager.asset");
            if (assets == null || assets.Length == 0) { Debug.LogWarning("No AudioManager settings found; audio module may be absent."); return; }
            var so = new SerializedObject(assets[0]);
            var prop = so.FindProperty("m_DisableAudio");
            if (prop == null) { Debug.LogWarning("m_DisableAudio not found."); return; }
            prop.boolValue = true;
            so.ApplyModifiedPropertiesWithoutUndo();
        }
    }
}
