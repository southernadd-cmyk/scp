// The camera: eye height, at one fixed point in the player's square, looking the way they face, so a
// turn turns on the spot. A step or a turn glides there, unless motion is reduced; anything bigger
// cuts straight to it.
using UnityEngine;

namespace Unremembered
{
    public class Rig
    {
        const float Eye = 1.75f;
        const float Pitch = 3f;          // degrees below level
        const float MoveTime = 0.9f;
        const float TurnTime = 0.6f;

        readonly Camera cam;
        readonly Ground ground;
        Vector3 fromPos, toPos;
        float fromYaw, toYaw, start, length;
        bool placed;

        public Rig(Camera camera, Ground g) { cam = camera; ground = g; }

        public bool Moving => placed && Time.time - start < length;

        public static Vector3 Ahead(float yaw) => new Vector3(Mathf.Sin(yaw * Mathf.Deg2Rad), 0f, Mathf.Cos(yaw * Mathf.Deg2Rad));

        // Where the camera stands: the middle of the square, or at a place, out on its south side
        // looking in, so the place can be seen whole.
        public static Vector3 Spot(int mx, int my, bool atPlace) => Ground.World(mx, my) + (atPlace ? Vector3.back * Scenery.BackAtPlace : Vector3.zero);

        public void Go(Vector3 spot, int facing, bool animate)
        {
            float yaw = facing * 45f;
            var now = cam.transform.position;
            float nowYaw = cam.transform.eulerAngles.y;
            bool step = placed && new Vector2(now.x - spot.x, now.z - spot.z).magnitude < Ground.Square * 1.6f
                        && Mathf.Abs(Mathf.DeltaAngle(nowYaw, yaw)) <= 95f;
            fromPos = new Vector3(now.x, 0f, now.z);
            fromYaw = nowYaw;
            toPos = spot;
            toYaw = yaw;
            start = Time.time;
            bool moved = new Vector2(fromPos.x - toPos.x, fromPos.z - toPos.z).magnitude > Ground.Square * 0.6f;
            length = animate && step ? (moved ? MoveTime : TurnTime) : 0f;
            placed = true;
            Tick();
        }

        public void Tick()
        {
            if (!placed) return;
            float k = length <= 0f ? 1f : Mathf.Clamp01((Time.time - start) / length);
            k = k * k * (3f - 2f * k);
            var p = Vector3.Lerp(fromPos, toPos, k);
            p.y = ground.Height(p.x, p.z) + Eye;
            cam.transform.position = p;
            cam.transform.rotation = Quaternion.Euler(Pitch, Mathf.LerpAngle(fromYaw, toYaw, k), 0f);
        }
    }
}
