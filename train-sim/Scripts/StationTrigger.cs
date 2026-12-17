using UnityEngine;

public enum PlatformSide { Left, Right, Both }

public class StationTrigger : MonoBehaviour
{
    public string stationName = "Central Station";
    public float startDistance = 150f;
    public float endDistance = 260f;
    public float stopMarkerDistance = 245f;
    public PlatformSide platformSide = PlatformSide.Left;

    public bool IsTrainWithinPlatform(float leadDist) => leadDist >= startDistance && leadDist <= endDistance;
}
