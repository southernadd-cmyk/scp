// Stand-ins for the parts of Unity's API the view uses, so the C# can be compiled on a PC without
// Unity (see check.sh). They only need the right names and types; nothing here runs. If the check
// reports something missing, add it here as Unity declares it, not as the code would like it to be.
#pragma warning disable CS0067, CS0626, CS0649, CS0169, CS0414, CS8618
using System;
using System.Collections.Generic;

namespace UnityEngine
{
    public class Object { public string name; public static void DestroyImmediate(Object o) { } }
    public class ScriptableObject : Object { public static T CreateInstance<T>() where T : ScriptableObject => default; }
    public class Component : Object { public GameObject gameObject; public Transform transform; }
    public class Behaviour : Component { public bool enabled; }
    public class MonoBehaviour : Behaviour { }
    public class GameObject : Object
    {
        public GameObject() { }
        public GameObject(string name) { }
        public Transform transform;
        public T AddComponent<T>() where T : Component => default;
    }
    public class Transform : Component
    {
        public Vector3 position;
        public Quaternion rotation;
        public Vector3 eulerAngles;
        public void SetParent(Transform parent, bool worldPositionStays) { }
    }
    public struct Vector2
    {
        public float x, y;
        public Vector2(float x, float y) { this.x = x; this.y = y; }
        public float magnitude => 0f;
        public static Vector2 operator *(Vector2 a, float d) => a;
    }
    public struct Vector3
    {
        public float x, y, z;
        public Vector3(float x, float y, float z) { this.x = x; this.y = y; this.z = z; }
        public static Vector3 up, down, right, left, forward, back, zero, one;
        public float magnitude => 0f;
        public float sqrMagnitude => 0f;
        public Vector3 normalized => this;
        public void Normalize() { }
        public static Vector3 Cross(Vector3 a, Vector3 b) => a;
        public static float Dot(Vector3 a, Vector3 b) => 0f;
        public static Vector3 Lerp(Vector3 a, Vector3 b, float t) => a;
        public static Vector3 operator +(Vector3 a, Vector3 b) => a;
        public static Vector3 operator -(Vector3 a, Vector3 b) => a;
        public static Vector3 operator -(Vector3 a) => a;
        public static Vector3 operator *(Vector3 a, float d) => a;
        public static Vector3 operator *(float d, Vector3 a) => a;
        public static Vector3 operator /(Vector3 a, float d) => a;
    }
    public struct Vector4 { public float x, y, z, w; }
    public struct Quaternion
    {
        public static Quaternion Euler(float x, float y, float z) => default;
        public static Quaternion identity;
        public static Vector3 operator *(Quaternion q, Vector3 v) => v;
        public static Quaternion operator *(Quaternion a, Quaternion b) => a;
    }
    public struct Color
    {
        public float r, g, b, a;
        public Color(float r, float g, float b) { this.r = r; this.g = g; this.b = b; a = 1f; }
        public Color(float r, float g, float b, float a) { this.r = r; this.g = g; this.b = b; this.a = a; }
        public static Color white, black, clear;
        public float maxColorComponent => 0f;
        public static Color Lerp(Color a, Color b, float t) => a;
        public static Color operator *(Color a, float b) => a;
        public static Color operator +(Color a, Color b) => a;
    }
    public static class Mathf
    {
        public const float PI = 3.14159265f, Deg2Rad = 0.0174532924f, Rad2Deg = 57.29578f;
        public static float Sin(float f) => 0f;
        public static float Cos(float f) => 0f;
        public static float Tan(float f) => 0f;
        public static float Atan(float f) => 0f;
        public static float Sqrt(float f) => 0f;
        public static float Abs(float f) => 0f;
        public static int Abs(int f) => 0;
        public static float Min(float a, float b) => a;
        public static int Min(int a, int b) => a;
        public static float Max(float a, float b) => a;
        public static int Max(int a, int b) => a;
        public static float Clamp(float v, float lo, float hi) => v;
        public static int Clamp(int v, int lo, int hi) => v;
        public static float Clamp01(float v) => v;
        public static float Lerp(float a, float b, float t) => a;
        public static float LerpAngle(float a, float b, float t) => a;
        public static float DeltaAngle(float a, float b) => 0f;
        public static float Floor(float f) => f;
        public static int FloorToInt(float f) => 0;
        public static int CeilToInt(float f) => 0;
        public static int RoundToInt(float f) => 0;
        public static float PerlinNoise(float x, float y) => 0f;
    }
    public enum CameraClearFlags { Skybox = 1, SolidColor = 2, Depth = 3, Nothing = 4 }
    public class Camera : Behaviour
    {
        public float nearClipPlane, farClipPlane, fieldOfView, aspect;
        public CameraClearFlags clearFlags;
        public Color backgroundColor;
    }
    public enum LightType { Spot, Directional, Point }
    public enum LightShadows { None, Hard, Soft }
    public class Light : Behaviour
    {
        public LightType type;
        public Color color;
        public float intensity, shadowStrength, shadowBias, shadowNormalBias;
        public LightShadows shadows;
    }
    public class Texture : Object { }
    public class Texture2D : Texture { }
    public class Cubemap : Texture { }
    public enum TextureWrapMode { Repeat, Clamp, Mirror, MirrorOnce }
    public class Shader : Object { public static Shader Find(string name) => null; }
    [Flags] public enum MaterialGlobalIlluminationFlags { None = 0, RealtimeEmissive = 1, BakedEmissive = 2, EmissiveIsBlack = 4 }
    public class Material : Object
    {
        public Material(Shader s) { }
        public Material(Material m) { }
        public MaterialGlobalIlluminationFlags globalIlluminationFlags;
        public void SetColor(string n, Color c) { }
        public void SetFloat(string n, float f) { }
        public void EnableKeyword(string k) { }
        public void SetTexture(string n, Texture t) { }
        public void SetTextureScale(string n, Vector2 s) { }
    }
    public class Mesh : Object
    {
        public Rendering.IndexFormat indexFormat;
        public void Clear() { }
        public void SetVertices(List<Vector3> v) { }
        public void SetNormals(List<Vector3> v) { }
        public void SetUVs(int channel, List<Vector2> uvs) { }
        public void SetTriangles(List<int> t, int submesh) { }
        public void RecalculateBounds() { }
    }
    public class MeshFilter : Component { public Mesh sharedMesh; }
    public class Renderer : Component { public Material sharedMaterial; public Rendering.ShadowCastingMode shadowCastingMode; public bool receiveShadows; }
    public class MeshRenderer : Renderer { }
    public static class Resources { public static T Load<T>(string path) where T : Object => default; }
    public enum FogMode { Linear = 1, Exponential, ExponentialSquared }
    public static class RenderSettings
    {
        public static bool fog;
        public static FogMode fogMode;
        public static float fogDensity;
        public static Color fogColor, ambientLight, ambientSkyColor, ambientEquatorColor, ambientGroundColor;
        public static Rendering.AmbientMode ambientMode;
        public static Material skybox;
        public static Light sun;
    }
    public static class Time { public static float time; }
    public static class Application { public static int targetFrameRate; public static string dataPath; }
    public static class QualitySettings
    {
        public static int vSyncCount;
        public static string[] names;
        public static Rendering.RenderPipelineAsset renderPipeline;
        public static int GetQualityLevel() => 0;
        public static void SetQualityLevel(int i, bool applyExpensiveChanges) { }
    }
    public static class Debug { public static void Log(object o) { } public static void LogWarning(object o) { } public static void LogError(object o) { } }
    public static class JsonUtility { public static T FromJson<T>(string json) => default; }
    public class WebGLInput { public static bool captureAllKeyboardInput; }
}

namespace UnityEngine.Rendering
{
    public enum IndexFormat { UInt16, UInt32 }
    public enum AmbientMode { Skybox, Trilight, Flat = 3, Custom }
    public enum ShadowCastingMode { Off, On, TwoSided, ShadowsOnly }
    public class RenderPipelineAsset : ScriptableObject { }
    public static class GraphicsSettings { public static RenderPipelineAsset defaultRenderPipeline; }
    public class VolumeParameter<T> { public T value; public void Override(T x) { } }
    public class FloatParameter : VolumeParameter<float> { }
    public class MinFloatParameter : FloatParameter { }
    public class ClampedFloatParameter : FloatParameter { }
    public class ColorParameter : VolumeParameter<Color> { }
    public class VolumeComponent : ScriptableObject { }
    public class VolumeProfile : ScriptableObject { public T Add<T>(bool overrides = false) where T : VolumeComponent => default; }
    public class Volume : MonoBehaviour { public bool isGlobal; public VolumeProfile sharedProfile; public VolumeProfile profile; }
}

namespace UnityEngine.Rendering.Universal
{
    public enum TonemappingMode { None, Neutral, ACES }
    public class TonemappingModeParameter : VolumeParameter<TonemappingMode> { }
    public enum FilmGrainLookup { Thin1, Thin2, Medium1 }
    public class FilmGrainLookupParameter : VolumeParameter<FilmGrainLookup> { }
    public class Tonemapping : VolumeComponent { public TonemappingModeParameter mode; }
    public class Bloom : VolumeComponent { public MinFloatParameter threshold, intensity; public ClampedFloatParameter scatter; }
    public class ColorAdjustments : VolumeComponent { public FloatParameter postExposure; public ClampedFloatParameter contrast, saturation; public ColorParameter colorFilter; }
    public class WhiteBalance : VolumeComponent { public ClampedFloatParameter temperature, tint; }
    public class Vignette : VolumeComponent { public ClampedFloatParameter intensity, smoothness; }
    public class FilmGrain : VolumeComponent { public FilmGrainLookupParameter type; public ClampedFloatParameter intensity, response; }
    public enum AntialiasingMode { None, FastApproximateAntialiasing, SubpixelMorphologicalAntiAliasing, TemporalAntiAliasing }
    public class UniversalAdditionalCameraData : MonoBehaviour
    {
        public bool renderPostProcessing, renderShadows;
        public AntialiasingMode antialiasing;
    }
    public static class CameraExtensions { public static UniversalAdditionalCameraData GetUniversalAdditionalCameraData(this Camera c) => default; }
    public class ScriptableRendererData : ScriptableObject { }
    public class PostProcessData : ScriptableObject { }
    public class UniversalRendererData : ScriptableRendererData { public PostProcessData postProcessData { get; set; } }
    public class UniversalRenderPipelineAsset : RenderPipelineAsset
    {
        public static UniversalRenderPipelineAsset Create(ScriptableRendererData rendererData = null) => default;
        public bool supportsHDR { get; set; }
        public int msaaSampleCount { get; set; }
        public float shadowDistance { get; set; }
        public int shadowCascadeCount { get; set; }
    }
}

namespace UnityEditor
{
    using UnityEngine;
    public static class AssetDatabase
    {
        public static T LoadAssetAtPath<T>(string path) where T : Object => default;
        public static Object[] LoadAllAssetsAtPath(string path) => null;
        public static void CreateAsset(Object o, string path) { }
        public static void SaveAssets() { }
        public static void Refresh() { }
    }
    public class AssetImporter : Object { public static AssetImporter GetAtPath(string path) => null; public void SaveAndReimport() { } }
    public enum TextureImporterType { Default = 0, NormalMap = 1 }
    public enum TextureImporterShape { Texture2D = 1, TextureCube = 2 }
    public enum TextureImporterGenerateCubemap { Spheremap = 1, Cylindrical = 2, FullCubemap = 5, AutoCubemap = 6 }
    public enum TextureImporterCompression { Uncompressed, Compressed, CompressedHQ, CompressedLQ }
    public class TextureImporter : AssetImporter
    {
        public TextureImporterType textureType;
        public TextureImporterShape textureShape;
        public TextureImporterGenerateCubemap generateCubemap;
        public TextureImporterCompression textureCompression;
        public bool sRGBTexture, crunchedCompression, mipmapEnabled;
        public int maxTextureSize, compressionQuality, anisoLevel;
        public TextureWrapMode wrapMode;
    }
    public class SerializedProperty { public bool boolValue; public int intValue; }
    public class SerializedObject
    {
        public SerializedObject(Object o) { }
        public SerializedProperty FindProperty(string name) => null;
        public bool ApplyModifiedPropertiesWithoutUndo() => true;
    }
    public enum BuildTarget { WebGL = 20 }
    [Flags] public enum BuildOptions { None = 0 }
    public struct BuildPlayerOptions { public string[] scenes; public string locationPathName; public BuildTarget target; public BuildOptions options; }
    public static class BuildPipeline { public static Build.Reporting.BuildReport BuildPlayer(BuildPlayerOptions o) => null; }
    public static class EditorApplication { public static void Exit(int code) { } }
    public class EditorBuildSettingsScene { public EditorBuildSettingsScene(string path, bool enabled) { } }
    public static class EditorBuildSettings { public static EditorBuildSettingsScene[] scenes; }
    public enum WebGLCompressionFormat { Brotli, Gzip, Disabled }
    public enum WebGLExceptionSupport { None, ExplicitlyThrownExceptionsOnly, FullWithoutStacktrace, FullWithStacktrace }
    public static class PlayerSettings
    {
        public static string companyName, productName;
        public static bool runInBackground, stripEngineCode;
        public static class SplashScreen { public static bool show; }
        public static class WebGL
        {
            public static WebGLCompressionFormat compressionFormat;
            public static bool decompressionFallback, dataCaching, nameFilesAsHashes;
            public static WebGLExceptionSupport exceptionSupport;
        }
    }
}

namespace UnityEditor.Build.Reporting
{
    public enum BuildResult { Unknown, Succeeded, Failed, Cancelled }
    public struct BuildSummary { public BuildResult result; public ulong totalSize; }
    public class BuildReport { public BuildSummary summary; }
}

namespace UnityEditor.SceneManagement
{
    public enum NewSceneSetup { EmptyScene, DefaultGameObjects }
    public enum NewSceneMode { Single, Additive }
    public struct Scene { }
    public static class EditorSceneManager
    {
        public static Scene NewScene(NewSceneSetup s, NewSceneMode m) => default;
        public static bool SaveScene(Scene scene, string path) => true;
    }
}

namespace System.Runtime.InteropServices { }
