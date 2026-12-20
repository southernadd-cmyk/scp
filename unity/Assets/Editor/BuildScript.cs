// Builds the WebGL view on GitHub (see .github/workflows/unity.yml). Nobody opens this project in the
// Unity editor, so everything a person would normally set up by hand is done here, in code: the scene,
// the render pipeline (URP), the materials, the player settings, and switching Unity's audio off.
using System;
using System.IO;
using UnityEditor;
using UnityEditor.Build.Reporting;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.Rendering.Universal;

namespace Unremembered
{
    public static class BuildScript
    {
        const string ScenePath = "Assets/Scenes/View.unity";

        public static void BuildWebGL()
        {
            try
            {
                SetUpPipeline();
                ImportTextures();
                MakeMaterials();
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

        // URP, made in code: one pipeline asset and its renderer, used at every quality level. HDR is
        // on for bloom and ACES tonemapping; the sun's shadows reach about 7 squares.
        static void SetUpPipeline()
        {
            Directory.CreateDirectory(Path.Combine(Application.dataPath, "Settings"));
            AssetDatabase.Refresh();
            var renderer = ScriptableObject.CreateInstance<UniversalRendererData>();
            var post = AssetDatabase.LoadAssetAtPath<PostProcessData>("Packages/com.unity.render-pipelines.universal/Runtime/Data/PostProcessData.asset");
            if (post != null) renderer.postProcessData = post;
            else Debug.LogWarning("URP's PostProcessData asset wasn't found; post-processing may be missing.");
            AssetDatabase.CreateAsset(renderer, "Assets/Settings/Renderer.asset");

            var pipeline = UniversalRenderPipelineAsset.Create(renderer);
            pipeline.supportsHDR = true;
            pipeline.msaaSampleCount = 1;
            pipeline.shadowDistance = 220f;
            pipeline.shadowCascadeCount = 2;
            AssetDatabase.CreateAsset(pipeline, "Assets/Settings/Pipeline.asset");
            var so = new SerializedObject(pipeline);
            SetBool(so, "m_MainLightShadowsSupported", true);
            SetBool(so, "m_SoftShadowsSupported", true);
            SetInt(so, "m_MainLightShadowmapResolution", 2048);
            so.ApplyModifiedPropertiesWithoutUndo();

            GraphicsSettings.defaultRenderPipeline = pipeline;
            int current = QualitySettings.GetQualityLevel();
            for (int i = 0; i < QualitySettings.names.Length; i++)
            {
                QualitySettings.SetQualityLevel(i, false);
                QualitySettings.renderPipeline = pipeline;
            }
            QualitySettings.SetQualityLevel(current, false);
            AssetDatabase.SaveAssets();
        }

        static void SetBool(SerializedObject so, string name, bool value)
        {
            var p = so.FindProperty(name);
            if (p != null) p.boolValue = value; else Debug.LogWarning("Pipeline setting not found: " + name);
        }

        static void SetInt(SerializedObject so, string name, int value)
        {
            var p = so.FindProperty(name);
            if (p != null) p.intValue = value; else Debug.LogWarning("Pipeline setting not found: " + name);
        }

        // Poly Haven textures (CC0; see ATTRIBUTION.md): 1k colour and normal maps, crunched for a small
        // download, and the sky photo made into a cube map.
        const string Textures = "Assets/Textures/";

        static void ImportTextures()
        {
            AssetDatabase.Refresh();
            foreach (var p in Palette.All)
            {
                if (p.texture == null) continue;
                SetUpTexture(Textures + p.texture + "_diff.jpg", false);
                SetUpTexture(Textures + p.texture + "_nor.jpg", true);
            }
            var sky = AssetImporter.GetAtPath(Textures + Palette.SkyTexture) as TextureImporter;
            if (sky == null) throw new Exception("Sky texture not found: " + Palette.SkyTexture);
            sky.textureShape = TextureImporterShape.TextureCube;
            sky.generateCubemap = TextureImporterGenerateCubemap.AutoCubemap;
            sky.maxTextureSize = 512;
            sky.textureCompression = TextureImporterCompression.Compressed;
            sky.mipmapEnabled = false;
            sky.SaveAndReimport();
        }

        static void SetUpTexture(string path, bool normal)
        {
            var t = AssetImporter.GetAtPath(path) as TextureImporter;
            if (t == null) throw new Exception("Texture not found: " + path);
            t.textureType = normal ? TextureImporterType.NormalMap : TextureImporterType.Default;
            t.sRGBTexture = !normal;
            t.maxTextureSize = 1024;
            t.textureCompression = TextureImporterCompression.Compressed;
            t.crunchedCompression = true;
            t.compressionQuality = 50;
            t.mipmapEnabled = true;
            t.anisoLevel = 4;
            t.wrapMode = TextureWrapMode.Repeat;
            t.SaveAndReimport();
        }

        // Every material in Palette.cs, plus the sky, saved under Resources so their shaders are built in.
        static void MakeMaterials()
        {
            string folder = "Assets/Resources/" + Palette.Folder;
            Directory.CreateDirectory(Path.Combine(Application.dataPath, "Resources", Palette.Folder));
            AssetDatabase.Refresh();
            var lit = Shader.Find("Universal Render Pipeline/Lit");
            var unlit = Shader.Find("Universal Render Pipeline/Unlit");
            var skybox = Shader.Find("Skybox/Cubemap");
            if (lit == null || unlit == null || skybox == null) throw new Exception("A URP or sky shader wasn't found.");
            foreach (var p in Palette.All)
            {
                var m = new Material(p.unlit ? unlit : lit) { name = p.name };
                m.SetColor("_BaseColor", p.color);
                if (!p.unlit)
                {
                    m.SetFloat("_Smoothness", p.smooth);
                    m.SetFloat("_Metallic", p.metal);
                    if (p.texture != null)
                    {
                        var colour = AssetDatabase.LoadAssetAtPath<Texture2D>(Textures + p.texture + "_diff.jpg");
                        var bumps = AssetDatabase.LoadAssetAtPath<Texture2D>(Textures + p.texture + "_nor.jpg");
                        if (colour == null || bumps == null) throw new Exception("Texture missing for " + p.name);
                        m.SetTexture("_BaseMap", colour);
                        m.SetTextureScale("_BaseMap", new Vector2(p.tile, p.tile));
                        m.SetTexture("_BumpMap", bumps);
                        m.SetFloat("_BumpScale", 1f);
                        m.EnableKeyword("_NORMALMAP");
                    }
                    if (p.glow.maxColorComponent > 0f)
                    {
                        m.EnableKeyword("_EMISSION");
                        m.SetColor("_EmissionColor", p.glow);
                        m.globalIlluminationFlags = MaterialGlobalIlluminationFlags.None;
                    }
                }
                AssetDatabase.CreateAsset(m, folder + "/" + p.name + ".mat");
            }
            var sky = new Material(skybox) { name = Palette.Sky };
            var cube = AssetDatabase.LoadAssetAtPath<Cubemap>(Textures + Palette.SkyTexture);
            if (cube == null) throw new Exception("The sky cube map wasn't made.");
            sky.SetTexture("_Tex", cube);
            AssetDatabase.CreateAsset(sky, folder + "/" + Palette.Sky + ".mat");
            AssetDatabase.SaveAssets();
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
            RenderSettings.ambientMode = AmbientMode.Trilight;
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
