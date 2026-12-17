# Train Sim World–Inspired 3D Train Simulator (Unity C#)

## Scene Hierarchy & Setup Guide (< 10 Minutes)

```text
TrainSimScene
├── MainCamera_Controller (Empty)
│   ├── FirstPersonController.cs        [CharacterController attached]
│   └── PlayerCamera (Camera)           [Tag: MainCamera]
├── Route_Track
│   ├── TrackSpline_Main (Empty)        [TrackSpline.cs, 6+ child Waypoint Transforms]
│   ├── TrackSpline_Siding (Empty)      [TrackSpline.cs, optional branch for junction]
│   ├── Signal_01 (Empty + 3 Spheres)   [TrackSignal.cs at distance 350m]
│   ├── Signal_02 (Empty + 3 Spheres)   [TrackSignal.cs at distance 900m]
│   ├── SpeedZone_60 (Empty)            [SpeedZone.cs: 450m to 850m, 60 km/h]
│   ├── Station_Central (Empty)         [StationTrigger.cs: 150m–260m]
│   └── Station_Harbor (Empty)          [StationTrigger.cs: 950m–1060m]
├── Train_Consist
│   ├── Loco_01 (Cube body + Cab)       [TrainPhysics.cs, TrainBogie.cs (Front/Rear child Bogie transforms)]
│   │   ├── DriverSeat (Empty)          [Assign to FirstPersonController.driverSeat]
│   │   ├── Lever_Throttle (Cube)       [CabInteractable.cs: ControlType.Throttle, Collider]
│   │   ├── Lever_TrainBrake (Cube)     [CabInteractable.cs: ControlType.TrainBrake, Collider]
│   │   ├── Lever_Reverser (Cube)       [CabInteractable.cs: ControlType.Reverser, Collider]
│   │   ├── Btn_Horn (Cylinder)         [CabInteractable.cs: ControlType.Horn, Collider]
│   │   ├── Btn_AWS (Cylinder)          [CabInteractable.cs: ControlType.AwsAcknowledge, Collider]
│   │   └── Btn_Doors (Cylinder)        [CabInteractable.cs: ControlType.DoorsLeft, Collider]
│   └── Coach_01 (Cube body)            [TrainBogie.cs (Front/Rear child Bogie transforms)]
└── GameSystems (Empty)
    ├── TimetableManager.cs             [Assign TrainPhysics + StationTriggers]
    └── TrainHUD.cs                     [Assign TrainPhysics, TimetableManager, TrackSpline]
```
