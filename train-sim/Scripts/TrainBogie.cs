using UnityEngine;

public class TrainBogie : MonoBehaviour
{
    [Header("Car Dimensions")]
    public float carLength = 18f;
    public float couplerGap = 1.1f;
    public float bogieWheelbase = 12f;
    public float bodyHeightOffset = 1.2f;
    public float massKg = 68000f;
    public bool isLocomotive = true;

    [Header("Visual Bogie Transforms (Optional)")]
    public Transform frontBogie;
    public Transform rearBogie;

    public float CurrentBrakeForceN { get; set; }
    public float CenterDistance { get; private set; }

    public void UpdateCarTransform(TrackSpline spline, float centerDist)
    {
        if (spline == null) return;
        CenterDistance = centerDist;

        float halfBase = bogieWheelbase * 0.5f;
        TrackSample front = spline.Sample(centerDist + halfBase);
        TrackSample rear = spline.Sample(Mathf.Max(0f, centerDist - halfBase));

        if (frontBogie != null)
        {
            frontBogie.position = front.position;
            frontBogie.rotation = Quaternion.LookRotation(front.forward, front.up);
        }
        if (rearBogie != null)
        {
            rearBogie.position = rear.position;
            rearBogie.rotation = Quaternion.LookRotation(rear.forward, rear.up);
        }

        Vector3 midPos = (front.position + rear.position) * 0.5f;
        Vector3 dir = front.position - rear.position;
        Vector3 forward = dir.sqrMagnitude > 1e-5f ? dir.normalized : front.forward;
        Vector3 up = ((front.up + rear.up) * 0.5f).normalized;

        transform.position = midPos + up * bodyHeightOffset;
        transform.rotation = Quaternion.LookRotation(forward, up);
    }
}
