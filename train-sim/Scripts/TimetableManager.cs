using System;
using System.Collections.Generic;
using UnityEngine;

[Serializable]
public class TimetableStop
{
    public StationTrigger station;
    public float targetArrivalSec = 90f;
    public float targetDepartureSec = 115f;
    public float dwellDuration = 12f;
    [HideInInspector] public bool completed;
}

public class TimetableManager : MonoBehaviour
{
    public TrainPhysics train;
    public List<TimetableStop> stops = new List<TimetableStop>();
    public List<SpeedZone> speedZones = new List<SpeedZone>();
    public List<TrackSignal> signals = new List<TrackSignal>();

    public int CurrentStopIndex { get; private set; }
    public int ActionPoints { get; private set; }
    public float RouteElapsedSec { get; private set; }
    public float BoardingProgress01 { get; private set; }
    public string ObjectiveText { get; private set; } = "Depart & proceed to first station";

    private bool _boardingActive;
    private float _boardingTimer;
    private float _speedPenaltyCd;

    private void Update()
    {
        if (train == null) return;
        RouteElapsedSec += Time.deltaTime;

        float limit = GetCurrentSpeedLimitKmh();
        if (train.SpeedKmh > limit + 3f)
        {
            _speedPenaltyCd -= Time.deltaTime;
            if (_speedPenaltyCd <= 0f)
            {
                _speedPenaltyCd = 2.0f;
                ActionPoints = Mathf.Max(0, ActionPoints - 15);
            }
        }

        if (CurrentStopIndex >= stops.Count)
        {
            ObjectiveText = $"Route Complete! Final Score: {ActionPoints} AP";
            return;
        }

        TimetableStop stop = stops[CurrentStopIndex];
        if (stop.station == null) return;

        bool inZone = stop.station.IsTrainWithinPlatform(train.LeadDistance);
        bool stopped = train.SpeedKmh < 0.8f;

        if (!_boardingActive)
        {
            float distToStop = stop.station.stopMarkerDistance - train.LeadDistance;
            ObjectiveText = $"Stop at {stop.station.stationName} ({Mathf.RoundToInt(distToStop)}m)";

            if (inZone && stopped)
            {
                bool doorMatch =
                    (stop.station.platformSide == PlatformSide.Left && train.doorsLeftOpen) ||
                    (stop.station.platformSide == PlatformSide.Right && train.doorsRightOpen) ||
                    (stop.station.platformSide == PlatformSide.Both && (train.doorsLeftOpen || train.doorsRightOpen));

                if (!doorMatch)
                {
                    ObjectiveText = $"Open {stop.station.platformSide} Doors to Board";
                }
                else
                {
                    _boardingActive = true;
                    _boardingTimer = 0f;
                    float err = Mathf.Abs(stop.station.stopMarkerDistance - train.LeadDistance);
                    int stopAp = err < 3f ? 150 : err < 10f ? 100 : 50;
                    int timeAp = RouteElapsedSec <= stop.targetArrivalSec + 10f ? 100 : 30;
                    ActionPoints += stopAp + timeAp;
                }
            }
        }
        else
        {
            _boardingTimer += Time.deltaTime;
            BoardingProgress01 = Mathf.Clamp01(_boardingTimer / stop.dwellDuration);
            ObjectiveText = $"Boarding at {stop.station.stationName} ({Mathf.RoundToInt(BoardingProgress01 * 100)}%)";

            if (_boardingTimer >= stop.dwellDuration)
            {
                if (train.doorsLeftOpen || train.doorsRightOpen)
                {
                    ObjectiveText = "Close Doors to Depart!";
                }
                else
                {
                    stop.completed = true;
                    _boardingActive = false;
                    BoardingProgress01 = 0f;
                    CurrentStopIndex++;
                }
            }
        }
    }

    public float GetCurrentSpeedLimitKmh()
    {
        float d = train != null ? train.LeadDistance : 0f;
        foreach (var z in speedZones)
            if (z != null && z.Contains(d)) return z.speedLimitKmh;
        return 120f;
    }

    public void GetNextSpeedLimit(out float nextLimit, out float distAhead)
    {
        float d = train != null ? train.LeadDistance : 0f;
        nextLimit = 120f;
        distAhead = float.MaxValue;
        foreach (var z in speedZones)
        {
            if (z != null && z.startDistance > d && (z.startDistance - d) < distAhead)
            {
                distAhead = z.startDistance - d;
                nextLimit = z.speedLimitKmh;
            }
        }
    }

    public TrackSignal GetNextSignal()
    {
        float d = train != null ? train.LeadDistance : 0f;
        TrackSignal best = null;
        float bestDist = float.MaxValue;
        foreach (var s in signals)
        {
            if (s != null && s.signalDistance > d && (s.signalDistance - d) < bestDist)
            {
                bestDist = s.signalDistance - d;
                best = s;
            }
        }
        return best;
    }
}
