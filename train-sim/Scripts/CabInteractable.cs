using UnityEngine;

public enum CabControlType
{
    Throttle,
    TrainBrake,
    IndependentBrake,
    DynamicBrake,
    Reverser,
    Horn,
    Headlights,
    DoorsLeft,
    DoorsRight,
    AwsAcknowledge,
    SwitchToggle
}

public class CabInteractable : MonoBehaviour
{
    public TrainPhysics train;
    public TrackSpline switchSpline;
    public CabControlType controlType;

    [Header("Visual Lever Rotation")]
    public Vector3 localAxis = Vector3.right;
    public float minAngle = -35f;
    public float maxAngle = 35f;

    private float _normalizedVal;

    private void Update()
    {
        if (train == null) return;
        float targetNorm = controlType switch
        {
            CabControlType.Throttle => train.throttleNotch / 8f,
            CabControlType.TrainBrake => train.trainBrake,
            CabControlType.IndependentBrake => train.independentBrake,
            CabControlType.DynamicBrake => train.dynamicBrake,
            CabControlType.Reverser => (train.reverser + 1) * 0.5f,
            _ => _normalizedVal
        };
        _normalizedVal = Mathf.Lerp(_normalizedVal, targetNorm, Time.deltaTime * 12f);
        float angle = Mathf.Lerp(minAngle, maxAngle, _normalizedVal);
        transform.localRotation = Quaternion.AngleAxis(angle, localAxis);
    }

    public void OnPress()
    {
        if (train == null) return;
        switch (controlType)
        {
            case CabControlType.Horn: train.hornActive = true; break;
            case CabControlType.Headlights: train.headlightsOn = !train.headlightsOn; break;
            case CabControlType.DoorsLeft: train.doorsLeftOpen = !train.doorsLeftOpen; break;
            case CabControlType.DoorsRight: train.doorsRightOpen = !train.doorsRightOpen; break;
            case CabControlType.AwsAcknowledge: train.AcknowledgeWarning(); break;
            case CabControlType.SwitchToggle:
                if (switchSpline != null) switchSpline.ToggleSwitch();
                break;
        }
    }

    public void OnDrag(float mouseDeltaY)
    {
        if (train == null || Mathf.Abs(mouseDeltaY) < 0.001f) return;
        float delta = mouseDeltaY * 0.08f;
        switch (controlType)
        {
            case CabControlType.Throttle:
                _normalizedVal = Mathf.Clamp01(_normalizedVal + delta);
                train.throttleNotch = Mathf.RoundToInt(_normalizedVal * 8f);
                break;
            case CabControlType.TrainBrake:
                train.trainBrake = Mathf.Clamp01(train.trainBrake + delta);
                break;
            case CabControlType.IndependentBrake:
                train.independentBrake = Mathf.Clamp01(train.independentBrake + delta);
                break;
            case CabControlType.DynamicBrake:
                train.dynamicBrake = Mathf.Clamp01(train.dynamicBrake + delta);
                break;
            case CabControlType.Reverser:
                _normalizedVal = Mathf.Clamp01(_normalizedVal + delta);
                train.reverser = _normalizedVal > 0.66f ? 1 : _normalizedVal < 0.33f ? -1 : 0;
                break;
        }
    }

    public void OnRelease()
    {
        if (train != null && controlType == CabControlType.Horn) train.hornActive = false;
    }
}
