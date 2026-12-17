using System.Collections.Generic;
using UnityEngine;

public struct TrackSample
{
    public Vector3 position;
    public Vector3 forward;
    public Vector3 up;
    public float gradePercent;
    public float distance;
}

public class TrackSpline : MonoBehaviour
{
    [Header("Control Points (Ordered)")]
    public List<Transform> controlPoints = new List<Transform>();
    [Min(4)] public int samplesPerSegment = 24;

    [Header("Junction / Switch (Optional End Connection)")]
    public TrackSpline nextBranchA;
    public TrackSpline nextBranchB;
    public bool useBranchB = false;

    [Header("Distance Markers")]
    public bool spawnDistanceMarkers = true;
    public float markerIntervalMeters = 100f;

    private readonly List<Vector3> _lutPos = new List<Vector3>();
    private readonly List<float> _lutDist = new List<float>();
    public float TotalLength { get; private set; }

    private void Awake()
    {
        if (controlPoints.Count == 0)
        {
            foreach (Transform child in transform) controlPoints.Add(child);
        }
        RebuildLUT();
        if (spawnDistanceMarkers) BuildDistanceMarkers();
    }

    public void RebuildLUT()
    {
        _lutPos.Clear();
        _lutDist.Clear();
        TotalLength = 0f;
        if (controlPoints.Count < 2) return;

        Vector3 prev = EvaluateRaw(0, 0f);
        _lutPos.Add(prev);
        _lutDist.Add(0f);

        int segCount = controlPoints.Count - 1;
        for (int s = 0; s < segCount; s++)
        {
            for (int i = 1; i <= samplesPerSegment; i++)
            {
                float t = i / (float)samplesPerSegment;
                Vector3 p = EvaluateRaw(s, t);
                TotalLength += Vector3.Distance(prev, p);
                _lutPos.Add(p);
                _lutDist.Add(TotalLength);
                prev = p;
            }
        }
    }

    private Vector3 EvaluateRaw(int segIndex, float t)
    {
        int i0 = Mathf.Clamp(segIndex - 1, 0, controlPoints.Count - 1);
        int i1 = Mathf.Clamp(segIndex, 0, controlPoints.Count - 1);
        int i2 = Mathf.Clamp(segIndex + 1, 0, controlPoints.Count - 1);
        int i3 = Mathf.Clamp(segIndex + 2, 0, controlPoints.Count - 1);

        Vector3 p0 = controlPoints[i0].position;
        Vector3 p1 = controlPoints[i1].position;
        Vector3 p2 = controlPoints[i2].position;
        Vector3 p3 = controlPoints[i3].position;

        float t2 = t * t;
        float t3 = t2 * t;
        return 0.5f * (
            (2f * p1) +
            (-p0 + p2) * t +
            (2f * p0 - 5f * p1 + 4f * p2 - p3) * t2 +
            (-p0 + 3f * p1 - 3f * p2 + p3) * t3
        );
    }

    public TrackSpline GetActiveNextBranch() => useBranchB && nextBranchB != null ? nextBranchB : nextBranchA;

    public void ToggleSwitch() => useBranchB = !useBranchB;

    public TrackSample Sample(float distance)
    {
        TrackSpline target = this;
        float localDist = distance;

        int safety = 0;
        while (localDist > target.TotalLength && target.GetActiveNextBranch() != null && safety++ < 8)
        {
            localDist -= target.TotalLength;
            target = target.GetActiveNextBranch();
        }

        if (target._lutPos.Count < 2)
        {
            return new TrackSample { position = target.transform.position, forward = Vector3.forward, up = Vector3.up };
        }

        localDist = Mathf.Clamp(localDist, 0f, target.TotalLength);
        int idx = target._lutDist.BinarySearch(localDist);
        if (idx < 0) idx = ~idx;
        idx = Mathf.Clamp(idx, 1, target._lutPos.Count - 1);

        float d0 = target._lutDist[idx - 1];
        float d1 = target._lutDist[idx];
        float frac = Mathf.Approximately(d1, d0) ? 0f : (localDist - d0) / (d1 - d0);

        Vector3 pos = Vector3.Lerp(target._lutPos[idx - 1], target._lutPos[idx], frac);
        Vector3 rawDir = (target._lutPos[idx] - target._lutPos[idx - 1]);
        Vector3 fwd = rawDir.sqrMagnitude > 1e-6f ? rawDir.normalized : Vector3.forward;
        float horiz = Mathf.Max(0.001f, new Vector2(fwd.x, fwd.z).magnitude);
        float gradePct = (fwd.y / horiz) * 100f;
        Vector3 right = Vector3.Cross(Vector3.up, fwd).normalized;
        Vector3 up = Vector3.Cross(fwd, right).normalized;

        return new TrackSample
        {
            position = pos,
            forward = fwd,
            up = up.sqrMagnitude > 0.1f ? up : Vector3.up,
            gradePercent = gradePct,
            distance = distance
        };
    }

    private void BuildDistanceMarkers()
    {
        if (TotalLength <= 1f || markerIntervalMeters <= 1f) return;
        GameObject holder = new GameObject("DistanceMarkers");
        holder.transform.SetParent(transform, false);
        for (float d = 0f; d <= TotalLength; d += markerIntervalMeters)
        {
            TrackSample s = Sample(d);
            GameObject post = GameObject.CreatePrimitive(PrimitiveType.Cube);
            post.name = $"Marker_{Mathf.RoundToInt(d)}m";
            post.transform.SetParent(holder.transform);
            Vector3 side = Vector3.Cross(Vector3.up, s.forward).normalized;
            post.transform.position = s.position + side * 2.4f + Vector3.up * 0.6f;
            post.transform.localScale = new Vector3(0.15f, 1.2f, 0.15f);
            Destroy(post.GetComponent<Collider>());
        }
    }

    private void OnDrawGizmos()
    {
        if (controlPoints.Count < 2) return;
        Gizmos.color = Color.cyan;
        Vector3 prev = controlPoints[0].position;
        for (int s = 0; s < controlPoints.Count - 1; s++)
        {
            for (int i = 1; i <= 12; i++)
            {
                Vector3 p = EvaluateRaw(s, i / 12f);
                Gizmos.DrawLine(prev, p);
                prev = p;
            }
        }
    }
}
