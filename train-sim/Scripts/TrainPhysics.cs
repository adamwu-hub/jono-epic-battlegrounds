using System.Collections.Generic;
using UnityEngine;

public enum RailCondition { Dry, Wet, Icy }

public class TrainPhysics : MonoBehaviour
{
    [Header("Route & Consist")]
    public TrackSpline currentSpline;
    public List<TrainBogie> consistCars = new List<TrainBogie>();
    public float startDistance = 120f;

    [Header("Locomotive Performance")]
    public float maxTractiveEffortKN = 320f;
    public float maxDynamicBrakeKN = 180f;
    public float maxAirBrakeForcePerCarKN = 110f;
    public float maxSpeedMps = 44.4f;
    public RailCondition railCondition = RailCondition.Dry;

    [Header("Brake Pipe (PSI)")]
    public float maxPipePsi = 90f;
    public float minServicePsi = 64f;
    public float pipeChargeRatePsiPerSec = 4.5f;
    public float pipeDropRatePsiPerSec = 9.0f;
    public float brakePropagationDelayPerCar = 0.28f;

    [Header("Live Controls (0..1 / Notches)")]
    [Range(0, 8)] public int throttleNotch = 0;
    [Range(-1, 1)] public int reverser = 1;
    [Range(0f, 1f)] public float trainBrake = 0.4f;
    [Range(0f, 1f)] public float independentBrake = 0f;
    [Range(0f, 1f)] public float dynamicBrake = 0f;

    [Header("Cab & Safety State")]
    public bool headlightsOn = true;
    public bool hornActive = false;
    public bool doorsLeftOpen = false;
    public bool doorsRightOpen = false;
    public bool emergencyBrakeActive = false;
    public bool awsWarningActive = false;
    public float awsWarningTimer = 0f;
    public bool wheelSlipActive = false;

    public float LeadDistance { get; private set; }
    public float SpeedMps { get; private set; }
    public float SpeedKmh => Mathf.Abs(SpeedMps) * 3.6f;
    public float BrakePipePsi { get; private set; }
    public float CurrentGradePercent { get; private set; }
    public string SafetyReason { get; private set; } = "";

    private float[] _carTargetPsi;
    private float[] _carActualPsi;

    private void Start()
    {
        LeadDistance = startDistance;
        BrakePipePsi = Mathf.Lerp(maxPipePsi, minServicePsi, trainBrake);
        if (consistCars.Count == 0)
        {
            TrainBogie selfBogie = GetComponent<TrainBogie>();
            if (selfBogie != null) consistCars.Add(selfBogie);
        }
        _carTargetPsi = new float[consistCars.Count];
        _carActualPsi = new float[consistCars.Count];
        for (int i = 0; i < consistCars.Count; i++)
        {
            _carTargetPsi[i] = BrakePipePsi;
            _carActualPsi[i] = BrakePipePsi;
        }
        UpdateConsistPositions();
    }

    private void Update()
    {
        if (awsWarningActive)
        {
            awsWarningTimer -= Time.deltaTime;
            if (awsWarningTimer <= 0f)
            {
                TriggerEmergencyBrake("AWS Warning Timeout");
            }
        }
    }

    private void FixedUpdate()
    {
        if (currentSpline == null || consistCars.Count == 0) return;

        float dt = Time.fixedDeltaTime;
        TrackSample leadSample = currentSpline.Sample(LeadDistance);
        CurrentGradePercent = leadSample.gradePercent;

        float targetPsi = emergencyBrakeActive ? 0f : Mathf.Lerp(maxPipePsi, minServicePsi, trainBrake);
        float rate = targetPsi > BrakePipePsi ? pipeChargeRatePsiPerSec : pipeDropRatePsiPerSec;
        if (emergencyBrakeActive) rate = 28f;
        BrakePipePsi = Mathf.MoveTowards(BrakePipePsi, targetPsi, rate * dt);

        float adhesion = railCondition == RailCondition.Dry ? 0.34f : railCondition == RailCondition.Wet ? 0.21f : 0.11f;
        float locoMass = 0f;
        float totalMass = 0f;
        foreach (var car in consistCars)
        {
            totalMass += car.massKg;
            if (car.isLocomotive) locoMass += car.massKg;
        }
        float maxAdhesionForceN = locoMass * 9.81f * adhesion;

        float throttleFrac = throttleNotch / 8f;
        float requestedTractionN = 0f;
        if (!emergencyBrakeActive && reverser != 0 && !doorsLeftOpen && !doorsRightOpen)
        {
            float speedFactor = 1f - Mathf.Clamp01(Mathf.Abs(SpeedMps) / maxSpeedMps) * 0.45f;
            requestedTractionN = throttleFrac * (maxTractiveEffortKN * 1000f) * speedFactor;
        }

        wheelSlipActive = requestedTractionN > maxAdhesionForceN && throttleNotch > 0;
        float actualTractionN = wheelSlipActive ? maxAdhesionForceN * 0.68f : requestedTractionN;
        float signedTractionN = actualTractionN * reverser;

        float absV = Mathf.Abs(SpeedMps);
        float rollingN = totalMass * (0.011f + 0.00018f * absV);
        float aeroDragN = 0.5f * 1.225f * 9.8f * 0.85f * absV * absV;
        float gradeAngle = Mathf.Atan(CurrentGradePercent * 0.01f);
        float gravityN = totalMass * 9.81f * Mathf.Sin(gradeAngle);

        float totalBrakeN = 0f;
        for (int i = 0; i < consistCars.Count; i++)
        {
            float lag = Mathf.Max(0.05f, (i + 1) * brakePropagationDelayPerCar);
            _carActualPsi[i] = Mathf.MoveTowards(_carActualPsi[i], BrakePipePsi, (30f / lag) * dt);
            float app = Mathf.Clamp01((maxPipePsi - _carActualPsi[i]) / (maxPipePsi - minServicePsi));
            if (emergencyBrakeActive) app = 1f;
            float carAirN = app * (maxAirBrakeForcePerCarKN * 1000f);
            float indN = consistCars[i].isLocomotive ? independentBrake * (maxAirBrakeForcePerCarKN * 1000f) : 0f;
            consistCars[i].CurrentBrakeForceN = carAirN + indN;
            totalBrakeN += consistCars[i].CurrentBrakeForceN;
        }
        float dynBrakeN = (absV > 1.5f && !emergencyBrakeActive) ? dynamicBrake * (maxDynamicBrakeKN * 1000f) : 0f;
        totalBrakeN += dynBrakeN;

        float netForceN = signedTractionN - gravityN;
        if (absV > 0.02f)
        {
            float resistSign = Mathf.Sign(SpeedMps);
            netForceN -= resistSign * (rollingN + aeroDragN + totalBrakeN);
        }
        else
        {
            if (Mathf.Abs(netForceN) <= totalBrakeN + rollingN)
            {
                SpeedMps = 0f;
                netForceN = 0f;
            }
        }

        float prevSpeed = SpeedMps;
        SpeedMps += (netForceN / Mathf.Max(1000f, totalMass)) * dt;
        if (prevSpeed * SpeedMps < 0f && totalBrakeN > Mathf.Abs(signedTractionN)) SpeedMps = 0f;

        LeadDistance = Mathf.Max(0f, LeadDistance + SpeedMps * dt);
        UpdateConsistPositions();
    }

    private void UpdateConsistPositions()
    {
        float cursor = LeadDistance;
        for (int i = 0; i < consistCars.Count; i++)
        {
            TrainBogie car = consistCars[i];
            car.UpdateCarTransform(currentSpline, cursor);
            if (i + 1 < consistCars.Count)
            {
                float nextLen = consistCars[i + 1].carLength;
                cursor -= (car.carLength * 0.5f + car.couplerGap + nextLen * 0.5f);
            }
        }
    }

    public void TriggerAwsWarning(string reason)
    {
        if (awsWarningActive || emergencyBrakeActive) return;
        awsWarningActive = true;
        awsWarningTimer = 4.0f;
        SafetyReason = reason;
    }

    public void AcknowledgeWarning()
    {
        awsWarningActive = false;
        awsWarningTimer = 0f;
        if (emergencyBrakeActive && SpeedMps < 0.05f)
        {
            emergencyBrakeActive = false;
            SafetyReason = "";
        }
    }

    public void TriggerEmergencyBrake(string reason)
    {
        emergencyBrakeActive = true;
        awsWarningActive = false;
        throttleNotch = 0;
        trainBrake = 1f;
        SafetyReason = reason;
    }
}
