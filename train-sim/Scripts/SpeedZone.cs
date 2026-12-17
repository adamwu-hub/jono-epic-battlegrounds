using UnityEngine;

public class SpeedZone : MonoBehaviour
{
    public float startDistance = 0f;
    public float endDistance = 500f;
    public float speedLimitKmh = 80f;

    public bool Contains(float dist) => dist >= startDistance && dist <= endDistance;
}
