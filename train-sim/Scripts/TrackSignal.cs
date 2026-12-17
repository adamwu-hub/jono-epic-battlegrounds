using UnityEngine;

public enum SignalAspect { Green, Yellow, Red }

public class TrackSignal : MonoBehaviour
{
    public TrainPhysics playerTrain;
    public float signalDistance = 350f;
    public float blockLength = 400f;
    public TrackSignal nextSignalAhead;
    public bool forceBlockOccupied = false;

    [Header("Light Renderers (Optional)")]
    public Renderer greenLight;
    public Renderer yellowLight;
    public Renderer redLight;

    public SignalAspect CurrentAspect { get; private set; } = SignalAspect.Green;
    private float _prevTrainDist;

    private void Start()
    {
        if (playerTrain != null) _prevTrainDist = playerTrain.LeadDistance;
    }

    private void Update()
    {
        if (playerTrain == null) return;

        bool blockOccupied = forceBlockOccupied;
        if (playerTrain.LeadDistance > signalDistance && playerTrain.LeadDistance < signalDistance + blockLength)
            blockOccupied = true;

        if (blockOccupied) CurrentAspect = SignalAspect.Red;
        else if (nextSignalAhead != null && nextSignalAhead.CurrentAspect == SignalAspect.Red) CurrentAspect = SignalAspect.Yellow;
        else CurrentAspect = SignalAspect.Green;

        UpdateLights();

        if (_prevTrainDist < signalDistance && playerTrain.LeadDistance >= signalDistance)
        {
            if (CurrentAspect == SignalAspect.Red)
                playerTrain.TriggerEmergencyBrake("SPAD: Passed Red Signal!");
            else if (CurrentAspect == SignalAspect.Yellow)
                playerTrain.TriggerAwsWarning("Caution: Passed Yellow Signal (Press Backspace)");
        }
        _prevTrainDist = playerTrain.LeadDistance;
    }

    private void UpdateLights()
    {
        if (greenLight) greenLight.material.color = CurrentAspect == SignalAspect.Green ? Color.green : Color.black;
        if (yellowLight) yellowLight.material.color = CurrentAspect == SignalAspect.Yellow ? Color.yellow : Color.black;
        if (redLight) redLight.material.color = CurrentAspect == SignalAspect.Red ? Color.red : Color.black;
    }
}
