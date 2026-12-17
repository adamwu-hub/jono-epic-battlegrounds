using UnityEngine;

public class TrainHUD : MonoBehaviour
{
    public TrainPhysics train;
    public TimetableManager timetable;

    private GUIStyle _boxStyle;
    private GUIStyle _warnStyle;

    private void OnGUI()
    {
        if (train == null) return;

        if (_boxStyle == null)
        {
            _boxStyle = new GUIStyle(GUI.skin.box) { fontSize = 14, alignment = TextAnchor.UpperLeft };
            _boxStyle.normal.textColor = Color.white;
            _warnStyle = new GUIStyle(GUI.skin.box) { fontSize = 16, fontStyle = FontStyle.Bold, alignment = TextAnchor.MiddleCenter };
            _warnStyle.normal.textColor = Color.yellow;
        }

        float curLimit = timetable != null ? timetable.GetCurrentSpeedLimitKmh() : 120f;
        float nextLimit = 120f, nextLimitDist = float.MaxValue;
        if (timetable != null) timetable.GetNextSpeedLimit(out nextLimit, out nextLimitDist);
        TrackSignal nextSig = timetable != null ? timetable.GetNextSignal() : null;

        string revStr = train.reverser > 0 ? "FWD" : train.reverser < 0 ? "REV" : "NEU";
        string sigStr = nextSig != null
            ? $"{nextSig.CurrentAspect} ({Mathf.RoundToInt(nextSig.signalDistance - train.LeadDistance)}m)"
            : "CLEAR";
        string nextLimStr = nextLimitDist < 5000f
            ? $"{nextLimit:0} km/h in {Mathf.RoundToInt(nextLimitDist)}m"
            : "None";

        string hudText =
            $"SPEED: {train.SpeedKmh:0.0} / {curLimit:0} km/h   |   NEXT LIMIT: {nextLimStr}\n" +
            $"THROTTLE: N{train.throttleNotch}   REVERSER: {revStr}   GRADE: {train.CurrentGradePercent:+0.0;-0.0;0.0}%\n" +
            $"BRAKE PIPE: {train.BrakePipePsi:0.0} PSI   TRAIN BRK: {train.trainBrake * 100f:0}%   DYN: {train.dynamicBrake * 100f:0}%\n" +
            $"NEXT SIGNAL: {sigStr}   |   RAIL: {train.railCondition} {(train.wheelSlipActive ? "[WHEEL SLIP!]" : "")}\n" +
            $"DOORS L/R: {(train.doorsLeftOpen ? "OPEN" : "CLS")}/{(train.doorsRightOpen ? "OPEN" : "CLS")}   " +
            $"AP: {(timetable != null ? timetable.ActionPoints : 0)}   |   {(timetable != null ? timetable.ObjectiveText : "")}";

        GUI.Box(new Rect(16, Screen.height - 132, 640, 116), hudText, _boxStyle);

        if (train.awsWarningActive)
        {
            GUI.Box(new Rect(Screen.width * 0.5f - 220, 24, 440, 44),
                $"AWS WARNING ({train.awsWarningTimer:0.0}s): {train.SafetyReason}", _warnStyle);
        }
        else if (train.emergencyBrakeActive)
        {
            _warnStyle.normal.textColor = Color.red;
            GUI.Box(new Rect(Screen.width * 0.5f - 220, 24, 440, 44),
                $"EMERGENCY BRAKE: {train.SafetyReason} (Stop & Backspace)", _warnStyle);
            _warnStyle.normal.textColor = Color.yellow;
        }
    }
}
