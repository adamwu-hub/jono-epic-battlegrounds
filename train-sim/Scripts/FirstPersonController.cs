using UnityEngine;

[RequireComponent(typeof(CharacterController))]
public class FirstPersonController : MonoBehaviour
{
    [Header("References")]
    public Camera playerCamera;
    public Transform driverSeat;
    public TrainPhysics train;

    [Header("Movement & Look")]
    public float walkSpeed = 4.5f;
    public float mouseSensitivity = 2.2f;
    public float interactRange = 4.0f;

    public bool IsSeated { get; private set; }
    public bool IsExteriorCam { get; private set; }

    private CharacterController _cc;
    private float _pitch;
    private float _yaw;
    private float _extYaw = 25f;
    private float _extPitch = 18f;
    private float _extDist = 18f;
    private CabInteractable _dragTarget;

    private void Awake()
    {
        _cc = GetComponent<CharacterController>();
        if (playerCamera == null) playerCamera = Camera.main;
    }

    private void Update()
    {
        if (Input.GetKeyDown(KeyCode.F)) ToggleSeat();
        if (Input.GetKeyDown(KeyCode.C)) ToggleExteriorCam();

        if (IsExteriorCam && train != null)
        {
            UpdateExteriorCam();
            HandleTrainHotkeys();
            return;
        }

        HandleLook();
        if (!IsSeated) HandleWalk();
        else if (driverSeat != null)
        {
            transform.position = driverSeat.position;
            HandleTrainHotkeys();
        }

        HandleCabRaycast();
    }

    private void ToggleSeat()
    {
        if (IsExteriorCam) IsExteriorCam = false;
        if (!IsSeated && driverSeat != null && Vector3.Distance(transform.position, driverSeat.position) < 3.5f)
        {
            IsSeated = true;
            _cc.enabled = false;
            transform.position = driverSeat.position;
            Cursor.lockState = CursorLockMode.None;
        }
        else if (IsSeated)
        {
            IsSeated = false;
            _cc.enabled = true;
            Cursor.lockState = CursorLockMode.Locked;
        }
    }

    private void ToggleExteriorCam()
    {
        IsExteriorCam = !IsExteriorCam;
        Cursor.lockState = IsExteriorCam ? CursorLockMode.None : (IsSeated ? CursorLockMode.None : CursorLockMode.Locked);
    }

    private void HandleWalk()
    {
        float h = Input.GetAxis("Horizontal");
        float v = Input.GetAxis("Vertical");
        Vector3 move = (transform.right * h + transform.forward * v) * walkSpeed;
        move.y = -9.81f;
        _cc.Move(move * Time.deltaTime);
    }

    private void HandleLook()
    {
        if (IsSeated && !Input.GetMouseButton(1)) return;
        _yaw += Input.GetAxis("Mouse X") * mouseSensitivity;
        _pitch = Mathf.Clamp(_pitch - Input.GetAxis("Mouse Y") * mouseSensitivity, -75f, 75f);
        transform.rotation = Quaternion.Euler(0f, _yaw, 0f);
        if (playerCamera != null) playerCamera.transform.localRotation = Quaternion.Euler(_pitch, 0f, 0f);
    }

    private void UpdateExteriorCam()
    {
        if (Input.GetMouseButton(1))
        {
            _extYaw += Input.GetAxis("Mouse X") * 3f;
            _extPitch = Mathf.Clamp(_extPitch - Input.GetAxis("Mouse Y") * 3f, 5f, 80f);
        }
        _extDist = Mathf.Clamp(_extDist - Input.mouseScrollDelta.y * 2f, 6f, 60f);
        Quaternion rot = Quaternion.Euler(_extPitch, _extYaw, 0f);
        Vector3 focus = train.transform.position + Vector3.up * 2f;
        playerCamera.transform.position = focus - (rot * Vector3.forward) * _extDist;
        playerCamera.transform.LookAt(focus);
    }

    private void HandleTrainHotkeys()
    {
        if (train == null) return;
        if (Input.GetKeyDown(KeyCode.W)) train.throttleNotch = Mathf.Min(8, train.throttleNotch + 1);
        if (Input.GetKeyDown(KeyCode.S)) train.throttleNotch = Mathf.Max(0, train.throttleNotch - 1);
        if (Input.GetKey(KeyCode.A)) train.trainBrake = Mathf.Clamp01(train.trainBrake + 0.6f * Time.deltaTime);
        if (Input.GetKey(KeyCode.D)) train.trainBrake = Mathf.Clamp01(train.trainBrake - 0.6f * Time.deltaTime);
        if (Input.GetKeyDown(KeyCode.R)) train.reverser = Mathf.Clamp(train.reverser + 1, -1, 1);
        if (Input.GetKeyDown(KeyCode.V)) train.reverser = Mathf.Clamp(train.reverser - 1, -1, 1);
        if (Input.GetKeyDown(KeyCode.Backspace)) train.AcknowledgeWarning();
        train.hornActive = Input.GetKey(KeyCode.Space);
    }

    private void HandleCabRaycast()
    {
        if (playerCamera == null) return;
        if (Input.GetMouseButtonDown(0))
        {
            Ray ray = playerCamera.ScreenPointToRay(Input.mousePosition);
            if (Physics.Raycast(ray, out RaycastHit hit, interactRange))
            {
                _dragTarget = hit.collider.GetComponent<CabInteractable>();
                if (_dragTarget != null) _dragTarget.OnPress();
            }
        }
        if (Input.GetMouseButton(0) && _dragTarget != null)
        {
            _dragTarget.OnDrag(Input.GetAxis("Mouse Y"));
        }
        if (Input.GetMouseButtonUp(0) && _dragTarget != null)
        {
            _dragTarget.OnRelease();
            _dragTarget = null;
        }
    }
}
