import type { LessonSeed } from "../types";

export const roboticsLessons: LessonSeed[] = [
  {
    skillId: "rob-architecture",
    title: "Robot Software Architecture: Sense, Plan, Act",
    objective: "Describe the sense-plan-act loop and layer a robot stack by timing requirements.",
    explanation: `Almost every robot runs a loop: **sense** (read sensors), **plan or decide** (state estimation, perception, planning), **act** (command actuators). The design question is where each piece runs and how fast.

A common **layered architecture** splits by time scale and criticality:

- **Low level (about 1 kHz to 20 kHz)**: motor current and torque loops, encoder reads, safety cutoffs. Runs on a microcontroller or RTOS with hard deadlines. Missing a deadline can damage hardware.
- **Mid level (about 50 to 1000 Hz)**: velocity and position control, state estimation, sensor fusion. Often real-time Linux or an embedded board.
- **High level (about 1 to 30 Hz)**: perception, mapping, path planning, behavior and task logic. Runs on Linux, usually with ROS 2, tolerates jitter.

The **real-time boundary** is the interface between layers. Keep hard real-time loops small, deterministic and independent of the high-level stack: if the planner crashes or stalls, the motor controller must still hold a safe state (stop, brake, hold) using a **watchdog** or a command timeout.

Other principles:
- **Separate policy from mechanism**: the planner picks goals; the controller tracks them.
- **Define clear message contracts** (units, frames, timestamps) between layers.
- **Timestamp everything** at the source so downstream code can reason about data age.
- **Fail safe**: define behavior when a sensor drops out or a message is late.

Behavior can be organized as a state machine or **behavior tree** for task logic.`,
    whyItMatters: "Your RTOS experience maps directly onto the low-level layer of robots, and the boundary to ROS 2 is exactly where embedded and AI engineers must collaborate. Good layering is what keeps a robot safe when high-level AI code misbehaves.",
    estimatedMinutes: 30,
    exercise: `Design exercise plus a small simulation, no hardware needed.

1. Pick a robot (differential-drive rover with a camera and lidar).
2. Draw a layered diagram listing each software component, its rate in Hz, where it runs (MCU, Linux, ROS 2 node) and its deadline type (hard or soft).
3. For each message crossing a layer boundary, list the fields, units and frame.
4. Write a Python script that simulates a high-level planner sending velocity commands at 10 Hz to a low-level loop at 100 Hz, with a 300 ms command timeout that stops the robot. Randomly drop planner messages and log when the safety stop triggers.

Done when: your diagram has rates and deadline types for every component, and the simulation prints the safety stop events when planner messages stop.`,
    advancedChallenge: `Add a second failure mode to the simulation: delayed (not dropped) messages with random latency. Make the low-level layer reject any command whose timestamp is older than 200 ms, and measure how often the robot stops under 5, 20 and 40 percent late-message rates.`,
    resourceIds: ["ros2-docs", "mit-ocw", "stanford-see"],
    questions: [
      { type: "mcq", prompt: "Which layer typically has the hardest real-time deadlines?", options: ["Motor current and torque control loop", "Task-level behavior logic", "Map building", "Logging"], answer: "Motor current and torque control loop", explanation: "Low-level loops run at kHz rates and a missed deadline can damage hardware, so they need deterministic execution." },
      { type: "truefalse", prompt: "If the high-level planner crashes, the low-level controller should keep running and move to a safe state.", answer: "true", explanation: "Safety-critical loops must be independent of high-level software, using command timeouts or watchdogs to stop or hold safely." },
      { type: "fill", prompt: "The three phases of the classic robot loop are sense, plan and ____.", answer: "act", explanation: "Sense-plan-act: read sensors, decide, then command actuators." },
      { type: "mcq", prompt: "Why timestamp sensor data at the source?", options: ["Downstream code can account for data age and latency", "It reduces file sizes", "It replaces calibration", "It speeds up the CPU"], answer: "Downstream code can account for data age and latency", explanation: "Filters and fusion need to know when a measurement was taken, not when it arrived." }
    ],
    flashcards: [
      { front: "What is the real-time boundary in a robot stack?", back: "The interface between hard real-time low-level loops and the soft real-time high-level software, designed so a high-level failure cannot compromise safety." },
      { front: "Typical rates by layer?", back: "Low level: kHz. Mid level: tens to hundreds of Hz. High level (perception, planning): about 1 to 30 Hz." },
      { front: "What is a command timeout?", back: "A watchdog in the low-level layer that stops or holds the actuators if fresh commands stop arriving." }
    ]
  },
  {
    skillId: "rob-ros2",
    title: "ROS 2: Nodes, Topics, Services, Actions and QoS",
    objective: "Build and inspect ROS 2 nodes that communicate over topics with appropriate QoS settings.",
    explanation: `**ROS 2** is middleware for robot software. A program is split into **nodes**, each doing one job. Nodes communicate through:

- **Topics**: publish/subscribe streams (sensor data, velocity commands). Many-to-many, no reply.
- **Services**: request/response for short calls (reset a map, set a parameter).
- **Actions**: long-running goals with feedback and cancellation (navigate to a pose).
- **Parameters**: runtime configuration of a node.

Underneath, ROS 2 uses **DDS** (a data-centric middleware) via an RMW layer, so there is no central master process.

**QoS profiles** control delivery. Key policies: **reliability** (reliable retransmits, best_effort may drop), **durability** (transient_local keeps the last message for late joiners, used for maps), **history/depth** (queue size). Publisher and subscriber QoS must be **compatible**: a reliable subscriber cannot receive from a best_effort publisher. Sensor streams usually use best_effort (the SensorDataQoS preset).

${"```"}cpp
#include <rclcpp/rclcpp.hpp>
#include <std_msgs/msg/string.hpp>

class Talker : public rclcpp::Node {
public:
  Talker() : Node("talker") {
    pub_ = create_publisher<std_msgs::msg::String>("chatter", 10);
    timer_ = create_wall_timer(std::chrono::milliseconds(100), [this] {
      std_msgs::msg::String m; m.data = "hello"; pub_->publish(m);
    });
  }
private:
  rclcpp::Publisher<std_msgs::msg::String>::SharedPtr pub_;
  rclcpp::TimerBase::SharedPtr timer_;
};
${"```"}

CLI tools: ${"`"}ros2 node list${"`"}, ${"`"}ros2 topic list${"`"}, ${"`"}ros2 topic echo /chatter${"`"}, ${"`"}ros2 topic hz /chatter${"`"}, ${"`"}ros2 topic info -v /chatter${"`"} (shows QoS), ${"`"}ros2 interface show std_msgs/msg/String${"`"}.`,
    whyItMatters: "ROS 2 is the de facto integration layer for research and commercial robots, including Jetson-based AI perception stacks. Being fluent with topics, QoS and the CLI is the entry ticket to robotics software roles.",
    estimatedMinutes: 60,
    exercise: `Use Docker on your Mac, no native ROS install needed.

1. Run docker run -it --rm ros:humble (official image) and open a second shell into it with docker exec -it <container> bash, running source /opt/ros/humble/setup.bash in each.
2. Run ros2 run demo_nodes_cpp talker in one shell and ros2 run demo_nodes_py listener in another.
3. Use ros2 node list, ros2 topic list, ros2 topic echo /chatter, ros2 topic hz /chatter and ros2 topic info -v /chatter and write down the QoS reported.
4. Write your own Python node with rclpy that subscribes to /chatter and republishes the message length as std_msgs/msg/Int32 on /chatter_len.

Done when: ros2 topic echo /chatter_len shows integer lengths and you can state the reliability and durability of the chatter publisher.`,
    advancedChallenge: `Make your publisher use best_effort reliability and your subscriber use reliable. Observe (with ros2 topic info -v and the warnings printed) that they fail to connect, then fix it using the SensorDataQoS profile on both sides.`,
    resourceIds: ["ros2-docs", "docker-docs"],
    questions: [
      { type: "mcq", prompt: "Which communication primitive fits a long-running navigate-to-pose request with progress feedback and cancel?", options: ["Action", "Topic", "Parameter", "Service"], answer: "Action", explanation: "Actions provide goals, feedback and cancellation for long tasks. Services are for short request/response calls." },
      { type: "truefalse", prompt: "A subscriber requesting reliable QoS can receive messages from a publisher offering best_effort.", answer: "false", explanation: "The publisher must offer at least the reliability the subscriber requests, so reliable subscribers do not match best_effort publishers." },
      { type: "fill", prompt: "The CLI command to print messages arriving on /scan is ros2 topic ____ /scan.", answer: "echo", explanation: "ros2 topic echo prints incoming messages; ros2 topic hz measures their rate." },
      { type: "mcq", prompt: "Which durability setting lets a late-joining subscriber still receive the last published message (for example a map)?", options: ["transient_local", "volatile", "best_effort", "keep_all"], answer: "transient_local", explanation: "transient_local makes the publisher retain its last message(s) for late joiners; volatile does not." }
    ],
    flashcards: [
      { front: "Topic vs service vs action?", back: "Topic: streaming pub/sub. Service: short request/response. Action: long goal with feedback and cancel." },
      { front: "Which command shows the QoS of a topic's endpoints?", back: "ros2 topic info -v <topic>." },
      { front: "Why use best_effort for sensors?", back: "Fresh data matters more than retransmitting stale samples, and it avoids stalls on lossy links." }
    ]
  },
  {
    skillId: "rob-sensors-actuators",
    title: "Sensors and Actuators: Encoders, IMUs, Lidar and Motors",
    objective: "Convert raw sensor and actuator quantities into physical units and identify typical error sources.",
    explanation: `**Encoders** measure shaft rotation in ticks. With quadrature decoding, counts per revolution (CPR) is 4 times the line count. Wheel distance:

distance = ticks / CPR * 2 * pi * r

Errors: wheel slip, wheel radius uncertainty, missed counts at high speed.

**IMU** (inertial measurement unit): a **gyroscope** measures angular velocity (rad/s), an **accelerometer** measures specific force (gravity plus acceleration, m/s^2), and optionally a **magnetometer** measures field direction. Gyros drift: integrating angular rate accumulates bias error. Accelerometers are noisy under vibration but give an absolute gravity reference. Datasheets give **noise density** and **bias instability**.

**Lidar** measures range by time of flight, publishing a scan of ranges at angles (ROS: sensor_msgs/msg/LaserScan). Issues: reflective and transparent surfaces, max range, motion distortion during a rotation.

**Cameras** give rich data but need calibration and lighting; depth cameras add range.

**Actuators**: brushed DC motors are driven with PWM through an H-bridge driver; brushless motors need electronic commutation (FOC). Stepper motors move in discrete steps. A **gear ratio** trades speed for torque. Always respect current limits, add **saturation** to commands, and consider a hardware **emergency stop**.

${"```"}python
import math
def ticks_to_m(ticks, cpr=2000, r=0.05):
    return ticks / cpr * 2 * math.pi * r
${"```"}

Sensors are noisy and biased, so the software must model that, which leads to filtering and estimation.`,
    whyItMatters: "Embedded engineers already speak SPI, I2C and timers, which is exactly how these devices connect. Knowing what each sensor really measures (and how it fails) is the basis for choosing and tuning estimation and control.",
    estimatedMinutes: 45,
    exercise: `Pure Python, no hardware.

1. Simulate a wheel encoder: a wheel of radius 0.05 m spins at 2 rev/s for 10 s, CPR 2000. Generate tick counts at 1 kHz, then add 1 percent random missed ticks.
2. Convert ticks to distance and compare with the ground truth.
3. Simulate a gyro measuring a constant true rate of 0 rad/s with bias 0.01 rad/s plus Gaussian noise (sigma 0.005). Integrate for 60 s and plot the heading drift.
4. Estimate the bias by averaging while stationary for the first 5 s and subtract it, then re-plot.

Done when: you can show both plots, and the bias-corrected drift is much smaller than the uncorrected one.`,
    advancedChallenge: `Add accelerometer-derived tilt (atan2 of two axes) for a simulated tilting body and print the RMS error of gyro-only integration versus accelerometer-only angle versus the truth, motivating a fusion filter.`,
    resourceIds: ["arm-developer", "ros2-docs", "mit-ocw"],
    questions: [
      { type: "output", prompt: "A wheel of radius 0.05 m, 1000 counts per revolution, reports 2000 ticks. Approximately how far did it travel?", code: "d = ticks / cpr * 2 * pi * r\n# ticks=2000, cpr=1000, r=0.05", options: ["0.314 m", "0.628 m", "1.257 m", "6.28 m"], answer: "0.628 m", explanation: "2000 / 1000 = 2 revolutions, each 2 * pi * 0.05 = 0.314 m, so 0.628 m." },
      { type: "truefalse", prompt: "Integrating a gyroscope's angular rate gives a heading estimate that drifts over time because of bias.", answer: "true", explanation: "A constant bias integrates into a growing angle error." },
      { type: "mcq", prompt: "What does a typical MEMS accelerometer at rest on a table measure?", options: ["About 9.81 m/s^2 along the vertical axis from gravity", "Zero on all axes", "Angular velocity", "Magnetic field"], answer: "About 9.81 m/s^2 along the vertical axis from gravity", explanation: "Accelerometers measure specific force, so a stationary one reads the reaction to gravity." },
      { type: "fill", prompt: "Quadrature decoding multiplies an encoder's line count by ____ to get counts per revolution.", answer: "4", explanation: "Counting both edges of both channels gives 4x resolution." }
    ],
    flashcards: [
      { front: "Distance from encoder ticks?", back: "distance = ticks / CPR * 2 * pi * wheel radius." },
      { front: "Gyro vs accelerometer weakness?", back: "Gyro drifts over time (bias integration). Accelerometer is noisy and corrupted by motion and vibration." },
      { front: "Why saturate actuator commands?", back: "To respect physical limits (current, voltage, speed) and protect hardware and users." }
    ]
  },
  {
    skillId: "rob-coordinate-systems",
    title: "Coordinate Systems: Frames, Rotations and tf2",
    objective: "Transform points between frames using rotation and translation and inspect frames with tf2.",
    explanation: `A robot has many **frames**: world or map, odom, base_link (the robot body), and a frame per sensor (lidar, camera, IMU). A measurement is meaningful only in its frame, so you need **transforms** between frames.

A rigid transform = rotation R plus translation t. A point p in frame B maps to frame A by

p_A = R * p_B + t

In 2D, a rotation by angle theta is

R = [[cos t, -sin t], [sin t, cos t]]

So rotating (1, 0) by 90 degrees counterclockwise gives (0, 1). Rotations do **not commute**: rotate then translate differs from translate then rotate, and in 3D, order of rotations matters. Chain transforms by multiplying 4x4 homogeneous matrices.

3D rotation representations: **Euler angles** (roll, pitch, yaw: intuitive but suffer gimbal lock), **rotation matrices**, and **quaternions** (x, y, z, w, compact, no gimbal lock, used by ROS messages). Always keep quaternions normalized.

**tf2** is the ROS 2 library that maintains a time-buffered tree of transforms. Conventions: **REP 103** (units: meters, radians, x forward, y left, z up) and **REP 105** (frame names: map -> odom -> base_link).

${"```"}bash
ros2 run tf2_ros static_transform_publisher --x 0.2 --y 0 --z 0.1 --yaw 0 --pitch 0 --roll 0 --frame-id base_link --child-frame-id lidar_link
ros2 run tf2_ros tf2_echo base_link lidar_link
ros2 run tf2_tools view_frames
${"```"}`,
    whyItMatters: "Most robotics bugs in perception and navigation are frame or unit mistakes, such as a lidar point used in the wrong frame. Fluent frame reasoning is a daily skill in perception, SLAM and manipulation work.",
    estimatedMinutes: 45,
    exercise: `Local Python plus Docker ROS.

1. In NumPy, write functions rot2d(theta) and a 3x3 homogeneous transform builder for 2D. Place a lidar at (0.3, 0) on a robot at pose (x=2, y=1, yaw=90 degrees) in the world. Transform a lidar point at (1, 0) into the world frame by hand and with code.
2. Verify the answer: lidar point in the robot frame is (1.3, 0), which in the world is (2, 2.3).
3. In the ros:humble Docker image, run a static_transform_publisher for world -> base_link and base_link -> lidar_link, then use tf2_echo world lidar_link and compare with your calculation.

Done when: your code and tf2_echo agree on the lidar frame position in the world.`,
    advancedChallenge: `Implement quaternion to rotation matrix and rotation matrix to yaw conversions, then test that composing two yaw quaternions equals adding yaw angles. Show gimbal lock numerically by setting pitch to 90 degrees in a ZYX Euler representation and observing the lost degree of freedom.`,
    resourceIds: ["ros2-docs", "mit-ocw", "stanford-see"],
    questions: [
      { type: "output", prompt: "Rotate the point (1, 0) by 90 degrees counterclockwise using the standard 2D rotation matrix. What is the result?", code: "R = [[cos t, -sin t], [sin t, cos t]],  t = 90 deg\np' = R * (1, 0)", options: ["(0, 1)", "(1, 0)", "(0, -1)", "(-1, 0)"], answer: "(0, 1)", explanation: "cos 90 = 0 and sin 90 = 1, so p' = (0*1 - 1*0, 1*1 + 0*0) = (0, 1)." },
      { type: "truefalse", prompt: "Rotation then translation gives the same result as translation then rotation.", answer: "false", explanation: "Rigid transforms do not commute: the translation is rotated if it comes before the rotation." },
      { type: "mcq", prompt: "What is the standard REP 105 chain of frames for a mobile robot?", options: ["map -> odom -> base_link", "base_link -> map -> odom", "odom -> map -> base_link", "world -> camera -> map"], answer: "map -> odom -> base_link", explanation: "REP 105 defines map as the global frame, odom as the smooth local frame and base_link attached to the robot." },
      { type: "fill", prompt: "ROS messages commonly represent 3D orientation with a unit ____.", answer: "quaternion", explanation: "Quaternions (x, y, z, w) avoid gimbal lock and are compact." }
    ],
    flashcards: [
      { front: "Transform a point from frame B to frame A?", back: "p_A = R * p_B + t, where R and t describe frame B's orientation and origin in A." },
      { front: "Why quaternions over Euler angles?", back: "No gimbal lock, compact, easy to interpolate and compose. Must be kept normalized." },
      { front: "ROS conventions for axes and units?", back: "REP 103: SI units, radians, x forward, y left, z up." }
    ]
  },
  {
    skillId: "rob-control-fundamentals",
    title: "Control Systems Fundamentals: Feedback, Stability and Step Response",
    objective: "Distinguish open-loop from closed-loop control and read a step response for rise time, overshoot and settling.",
    explanation: `**Open-loop control** sends a command without measuring the result (run the motor at 50 percent PWM and hope for 1 m/s). It is simple but fails under disturbances, load changes and battery sag. **Closed-loop (feedback) control** measures the output, computes the **error** = setpoint - measurement, and adjusts the command to reduce it.

A common test is the **step response**: change the setpoint suddenly and watch the output. Key metrics:
- **Rise time**: time to go from 10 to 90 percent of the final value.
- **Overshoot**: how far the output exceeds the setpoint, as a percentage.
- **Settling time**: time to stay within a band (often 2 to 5 percent).
- **Steady-state error**: remaining error after settling.

A **first-order system** (for example a motor's speed responding to voltage) behaves like

dy/dt = (K * u - y) / tau

Its step response is y(t) = K * u * (1 - e^(-t/tau)). After one time constant tau the output has reached about **63.2 percent** of its final value, and after 4 tau about 98 percent.

**Stability**: a system is stable if bounded inputs give bounded outputs. Feedback with too much gain, or with delay, can make the system oscillate or diverge. More gain gives a faster response but eventually instability. Delays (sensor latency, communication, filtering) reduce the usable gain.

${"```"}python
tau, dt, y = 0.5, 0.01, 0.0
for k in range(500):
    y += dt * (1.0 - y) / tau   # unit step, K = 1
${"```"}`,
    whyItMatters: "Every motor, gimbal, balancing robot and drone depends on feedback loops, and RTOS engineers already own the timing side. Understanding step response and stability is how you tune and debug controllers instead of guessing gains.",
    estimatedMinutes: 45,
    exercise: `Pure Python with NumPy and matplotlib.

1. Simulate the first-order plant above with tau = 0.5 s and a unit step, using Euler integration with dt = 0.01.
2. Plot the response and confirm y(tau) is about 0.632.
3. Add a proportional controller u = Kp * (r - y) with r = 1. Plot the response for Kp = 1, 5, 20 and observe steady-state error (this plant with P control has nonzero error).
4. Add a pure delay of 0.2 s (use a buffer of past commands) and increase Kp until the system oscillates.

Done when: you have plots for each case and can state the Kp at which delay causes visible oscillation.`,
    advancedChallenge: `Convert the plant to a second-order system (mass-spring-damper) with parameters you choose, find its natural frequency and damping ratio, and show that overshoot depends on damping ratio as the standard formula predicts.`,
    resourceIds: ["mit-ocw", "stanford-see"],
    questions: [
      { type: "mcq", prompt: "After one time constant, a first-order system's step response reaches about what fraction of its final value?", options: ["37 percent", "50 percent", "63 percent", "98 percent"], answer: "63 percent", explanation: "1 - e^-1 = 0.632." },
      { type: "truefalse", prompt: "Open-loop control measures the output and corrects for disturbances.", answer: "false", explanation: "Open-loop control applies a command without feedback. Measuring and correcting is closed-loop control." },
      { type: "fill", prompt: "The difference between setpoint and measured value is called the ____.", answer: "error", explanation: "error = setpoint - measurement drives the feedback controller." },
      { type: "mcq", prompt: "What commonly limits how high a feedback gain can be raised before oscillation?", options: ["Delay and lag in the loop", "The color of the wires", "Compiler optimization level only", "The number of nodes in ROS"], answer: "Delay and lag in the loop", explanation: "Latency adds phase lag, which turns strong correction into overcorrection and oscillation." }
    ],
    flashcards: [
      { front: "Open loop vs closed loop?", back: "Open loop: command without measuring. Closed loop: measure output, compute error, adjust command." },
      { front: "Name four step response metrics.", back: "Rise time, overshoot, settling time, steady-state error." },
      { front: "First-order step response formula?", back: "y(t) = K * u * (1 - e^(-t/tau)); about 63.2 percent at t = tau." }
    ]
  },
  {
    skillId: "rob-pid",
    title: "PID Controllers: Terms, Windup and Discrete Implementation",
    objective: "Implement a discrete PID controller with anti-windup and tune it on a simulated plant.",
    explanation: `A **PID controller** computes a command from the error e = setpoint - measurement:

u = Kp * e + Ki * integral(e dt) + Kd * de/dt

- **P** reacts to current error: more gain is faster but can overshoot and oscillate. Pure P often leaves steady-state error.
- **I** accumulates past error, removing steady-state error, but adds lag and overshoot.
- **D** reacts to the rate of change, adding damping, but amplifies measurement noise.

**Discrete implementation** at period dt:

${"```"}cpp
struct Pid {
  float kp, ki, kd, umin, umax;
  float integ = 0, prev_meas = 0;
  float update(float setpoint, float meas, float dt) {
    float e = setpoint - meas;
    float d = -(meas - prev_meas) / dt;   // derivative on measurement
    prev_meas = meas;
    float u_unsat = kp * e + ki * (integ + e * dt) + kd * d;
    float u = u_unsat < umin ? umin : (u_unsat > umax ? umax : u_unsat);
    if (u == u_unsat || (u_unsat - u) * e < 0)   // anti-windup
      integ += e * dt;
    return u;
  }
};
${"```"}

Practical details:
- **Integral windup**: when the actuator saturates, the integrator keeps growing, then overshoots badly on release. Fix with clamping or conditional integration, as above.
- **Derivative kick**: differentiating the error causes a spike on setpoint changes; differentiate the measurement instead.
- **Derivative filtering**: low-pass the D term.
- Run at a **fixed, known dt**, ideally from a timer interrupt or RTOS task.

**Tuning**: start with Ki = Kd = 0, raise Kp until it oscillates, back off to about half, add Kd to damp, then add small Ki for steady-state error. Ziegler-Nichols gives a starting point.`,
    whyItMatters: "PID loops run motors, gimbals, thermal systems and flight controllers. You are likely to write or review one in embedded C++ on an RTOS, where timing jitter, saturation and windup are the real-world problems.",
    estimatedMinutes: 60,
    exercise: `Pure Python (or C++ if you prefer), simulation only.

1. Implement the PID above in Python and a plant: velocity of a motor with first-order lag (tau = 0.3 s) and output limited to [-1, 1].
2. Run a step to setpoint 0.8, then a load disturbance (subtract 0.2 from the plant input at t = 5 s).
3. Show the response for P only, PI, and PID, plotting the output and command.
4. Demonstrate windup: use a setpoint of 5 (unreachable), run for 5 s, then drop the setpoint to 0.5 with and without anti-windup, and compare the recovery time.

Done when: plots show PI removing steady-state error, anti-windup reducing overshoot after saturation, and you report the final tuned gains.`,
    advancedChallenge: `Add measurement noise and a first-order low-pass filter on the derivative term. Compare control effort variance with and without the filter, then port the controller to a fixed-point or float C++ class with unit tests for saturation and windup.`,
    resourceIds: ["mit-ocw", "stanford-see", "embedded-artistry"],
    questions: [
      { type: "output", prompt: "With Kp = 2, Ki = 0, Kd = 0, setpoint 5 and measurement 2, what is the controller output?", code: "e = setpoint - meas\nu = Kp * e", options: ["3", "6", "7", "10"], answer: "6", explanation: "e = 5 - 2 = 3, so u = 2 * 3 = 6." },
      { type: "mcq", prompt: "What is integral windup?", options: ["The integrator growing while the actuator is saturated", "Noise in the D term", "A wiring problem in motors", "Overheating of the CPU"], answer: "The integrator growing while the actuator is saturated", explanation: "Accumulated integral keeps growing when output cannot respond, causing large overshoot afterwards." },
      { type: "truefalse", prompt: "The derivative term tends to amplify high-frequency measurement noise.", answer: "true", explanation: "Differentiating noisy data produces large spikes, so D is usually low-pass filtered." },
      { type: "fill", prompt: "Which PID term removes steady-state error? (P, I or D)", answer: "I", explanation: "The integral term keeps accumulating until error is driven to zero." }
    ],
    flashcards: [
      { front: "What does each PID term do?", back: "P: reacts to current error. I: removes steady-state error using accumulated error. D: damps using error rate." },
      { front: "Two anti-windup methods?", back: "Clamp the integrator, or stop integrating while the output is saturated and error would push further into saturation." },
      { front: "Why differentiate the measurement, not the error?", back: "It avoids a large derivative kick when the setpoint changes suddenly." }
    ]
  },
  {
    skillId: "rob-state-estimation",
    title: "State Estimation: Noise, Uncertainty and Dead Reckoning",
    objective: "Model sensor noise and implement dead reckoning for a differential-drive robot, showing how error accumulates.",
    explanation: `The **state** of a robot (position, heading, velocity) is rarely measured directly. **State estimation** infers it from noisy, indirect measurements.

Sensor errors come in two kinds: **random noise** (often modeled as Gaussian with variance sigma^2) and **bias** (a systematic offset). Averaging N independent noisy samples reduces the noise standard deviation by sqrt(N), but cannot remove bias.

**Dead reckoning (odometry)** integrates motion from wheel encoders. For a differential-drive robot with wheel speeds vl and vr and wheel separation L:

v = (vr + vl) / 2
omega = (vr - vl) / L

${"```"}python
import math
def step(x, y, th, vl, vr, L, dt):
    v = (vr + vl) / 2
    w = (vr - vl) / L
    x += v * math.cos(th) * dt
    y += v * math.sin(th) * dt
    th += w * dt
    return x, y, th
${"```"}

Because each step integrates measurements, error **accumulates without bound**: a small heading error causes a position error that grows with distance. Slip, uneven floors and radius errors add drift. Heading errors are especially harmful because they rotate all future motion.

To bound error, fuse dead reckoning with **absolute** references (GPS, lidar scan matching, landmarks, a map). Estimates should carry **uncertainty** (a covariance), not just a value: knowing how wrong you might be lets later stages weigh sources correctly.

Useful tool: record data (rosbag) and compare estimates against ground truth in simulation or motion capture.`,
    whyItMatters: "Every autonomous robot needs a position estimate, and odometry drift is the first problem you meet. This is the conceptual stepping stone to Kalman filters and sensor fusion.",
    estimatedMinutes: 45,
    exercise: `Python simulation.

1. Implement the dead-reckoning step above and drive a simulated robot (L = 0.5 m) around a 5 m square using ground truth wheel speeds.
2. Add noise: multiply each wheel speed by (1 + N(0, 0.02)) and add a constant bias of 0.5 percent to the right wheel.
3. Run 50 trials and plot the end-point scatter relative to the true end point; compute mean and standard deviation of position error.
4. Double the path length and show the error growth.

Done when: you have a scatter plot, error statistics for both path lengths, and you can explain why error grows with distance.`,
    advancedChallenge: `Propagate the pose covariance analytically using a linearized motion model (first-order error propagation) and overlay the 2-sigma ellipse on your Monte Carlo scatter plot to see how well they agree.`,
    resourceIds: ["mit-ocw", "stanford-see", "ros2-docs"],
    questions: [
      { type: "output", prompt: "A differential-drive robot has wheel separation L = 0.5 m, left wheel speed 0.4 m/s and right 0.6 m/s. What are v and omega?", code: "v = (vr + vl) / 2\nomega = (vr - vl) / L", options: ["v = 0.5 m/s, omega = 0.4 rad/s", "v = 0.5 m/s, omega = 0.2 rad/s", "v = 1.0 m/s, omega = 0.4 rad/s", "v = 0.2 m/s, omega = 0.5 rad/s"], answer: "v = 0.5 m/s, omega = 0.4 rad/s", explanation: "v = (0.6 + 0.4) / 2 = 0.5 and omega = (0.6 - 0.4) / 0.5 = 0.4 rad/s." },
      { type: "truefalse", prompt: "Averaging many samples removes a constant sensor bias.", answer: "false", explanation: "Averaging reduces random noise but a bias is a systematic offset that remains in the mean." },
      { type: "mcq", prompt: "Why does dead-reckoning error grow over time?", options: ["Each step integrates noisy measurements, so errors accumulate", "Batteries drain", "Encoders stop working", "Floating point has no precision"], answer: "Each step integrates noisy measurements, so errors accumulate", explanation: "Integration adds up small errors without any correction from an absolute reference." },
      { type: "fill", prompt: "Averaging N independent samples reduces noise standard deviation by a factor of square root of ____.", answer: "N", explanation: "The standard error of the mean scales as sigma / sqrt(N)." }
    ],
    flashcards: [
      { front: "Differential-drive kinematics?", back: "v = (vr + vl) / 2, omega = (vr - vl) / L." },
      { front: "Noise vs bias?", back: "Noise is random and averages down. Bias is a systematic offset that must be calibrated or estimated." },
      { front: "How do you bound dead-reckoning drift?", back: "Fuse it with absolute measurements such as GPS, lidar scan matching or landmarks." }
    ]
  },
  {
    skillId: "rob-kalman",
    title: "Kalman Filter Fundamentals: Predict and Update",
    objective: "Implement a 1D Kalman filter and explain the Kalman gain, covariance and the predict/update cycle.",
    explanation: `The **Kalman filter** is the optimal linear estimator for a system with Gaussian noise. It keeps an estimate x and its uncertainty P (variance in 1D, covariance matrix in general) and repeats two steps.

**Predict**: propagate the state with a motion model and grow uncertainty by process noise Q.

x = F * x + B * u
P = F * P * F^T + Q

**Update**: correct with a measurement z that has noise R.

K = P * H^T * (H * P * H^T + R)^-1   (Kalman gain)
x = x + K * (z - H * x)
P = (I - K * H) * P

In 1D with a static state (F = 1, H = 1):

${"```"}python
def kf_step(x, P, z, Q, R):
    P = P + Q                 # predict
    K = P / (P + R)           # gain
    x = x + K * (z - x)       # update
    P = (1 - K) * P
    return x, P
${"```"}

Intuition: **K near 1** means trust the measurement (R small or P large); **K near 0** means trust the prediction. Example: P = 4, R = 1 gives K = 0.8, so with x = 10 and z = 12 the new x = 10 + 0.8 * 2 = 11.6.

**Tuning**: Q encodes how much you distrust the motion model, R how noisy the sensor is. Wrong values give lag (Q too small) or noisy output (Q too large). A 2D example has state [position, velocity] with F = [[1, dt], [0, 1]] and a position-only measurement H = [1, 0]; velocity is inferred even though it is never measured.`,
    whyItMatters: "Kalman filters run inside nearly every flight controller, GPS receiver, SLAM system and robot localizer. Understanding it, not just using a library, lets you debug divergence and tune it intelligently.",
    estimatedMinutes: 60,
    exercise: `Python with NumPy.

1. Implement the 1D filter above to estimate a constant value of 5.0 from noisy measurements (sigma = 1.0, R = 1) over 100 steps with Q = 1e-5. Plot measurements, estimate and the +/- 2 sqrt(P) band.
2. Implement the 2D constant-velocity filter (state [pos, vel], dt = 0.1) with a position-only measurement (sigma = 0.5). Simulate a target moving at 1 m/s.
3. Plot estimated velocity versus true velocity and show it converges.
4. Try Q too small and too large and describe the visible effect.

Done when: the estimated velocity converges to about 1 m/s, the error stays within the 2-sigma band most of the time, and you can describe the effect of Q.`,
    advancedChallenge: `Add a step change in the target's velocity at t = 5 s and measure how quickly the filter recovers for different Q values. Then print the normalized innovation squared (NIS) over time and check that its average is near the measurement dimension, as a consistency test.`,
    resourceIds: ["mit-ocw", "stanford-see"],
    questions: [
      { type: "output", prompt: "In a 1D Kalman update, P = 4 and R = 1. What is the Kalman gain K = P / (P + R)?", code: "K = P / (P + R)\nP = 4, R = 1", options: ["0.2", "0.25", "0.8", "4"], answer: "0.8", explanation: "K = 4 / 5 = 0.8, so the filter weights the measurement heavily." },
      { type: "truefalse", prompt: "A Kalman gain near 0 means the filter largely ignores the new measurement.", answer: "true", explanation: "With K near 0 the update x + K * (z - x) barely changes the prediction." },
      { type: "mcq", prompt: "What does increasing the process noise Q do?", options: ["Makes the filter trust the model less and respond faster to measurements", "Makes the filter ignore measurements", "Reduces measurement noise", "Removes bias"], answer: "Makes the filter trust the model less and respond faster to measurements", explanation: "Larger Q inflates P in prediction, which raises K and shifts weight to the sensor." },
      { type: "fill", prompt: "The two steps of the Kalman filter loop are predict and ____.", answer: "update|correct", explanation: "Predict with the motion model, then update (correct) with a measurement." }
    ],
    flashcards: [
      { front: "1D Kalman filter equations?", back: "P += Q; K = P / (P + R); x += K * (z - x); P = (1 - K) * P." },
      { front: "What do Q and R represent?", back: "Q: process (model) noise covariance. R: measurement noise covariance." },
      { front: "Why can a Kalman filter estimate velocity from position only?", back: "The motion model links velocity to position change, so repeated position measurements make velocity observable." }
    ]
  },
  {
    skillId: "rob-sensor-fusion",
    title: "Sensor Fusion: Complementary Filters and the EKF",
    objective: "Fuse gyro and accelerometer data with a complementary filter and explain how an EKF extends the Kalman filter to nonlinear models.",
    explanation: `No single sensor is good everywhere, but their errors are complementary. A **gyro** is accurate over short times but drifts; an **accelerometer** gives an absolute tilt reference but is noisy under motion.

A **complementary filter** blends them: high-pass the gyro, low-pass the accelerometer.

${"```"}python
# alpha close to 1 (e.g. 0.98), dt in seconds
angle = alpha * (angle + gyro_rate * dt) + (1 - alpha) * accel_angle
${"```"}

With alpha = 0.98, angle = 10 deg, gyro = 2 deg/s, dt = 0.1 and accel angle = 12 deg: 0.98 * 10.2 + 0.02 * 12 = 10.236 deg. It is cheap, needs no covariance, and runs happily on a microcontroller.

The **Extended Kalman Filter (EKF)** handles **nonlinear** models f(x, u) and h(x) by linearizing about the current estimate with Jacobians:

F = df/dx, H = dh/dx

x_pred = f(x, u); P = F P F^T + Q; then update using H. Typical use: fuse wheel odometry (smooth, drifts) with IMU yaw rate and occasional absolute fixes (GPS or visual landmarks).

In ROS 2, the **robot_localization** package provides ekf_node, configured with which fields of each sensor topic to use. Common mistakes: wrong frame or covariance values, double counting the same information (fusing both velocity and its integrated position from one source), and unsynchronized timestamps.

Rule of thumb: start with the simplest filter that meets the accuracy needs, and check consistency using logged data.`,
    whyItMatters: "Real robots, drones and AR devices live on fused estimates, and the EKF is the workhorse behind navigation stacks. The complementary filter is a staple of embedded IMU code you may write on a microcontroller.",
    estimatedMinutes: 60,
    exercise: `Python simulation.

1. Simulate a tilting body: true angle theta(t) = 20 deg * sin(0.5 t) over 60 s. Generate a gyro (true rate + bias 0.5 deg/s + noise) and an accelerometer angle (true + noise 2 deg, plus occasional 10 degree disturbance bursts) at 100 Hz.
2. Compute three estimates: gyro-only integration, accelerometer-only, and the complementary filter with alpha = 0.98.
3. Report the RMS error of each versus truth and plot them.
4. Sweep alpha from 0.8 to 0.999 and plot RMS error versus alpha.

Done when: the complementary filter beats both single sensors in RMS error, and you can name the alpha that works best on your data.`,
    advancedChallenge: `Implement an EKF for a unicycle model with state [x, y, theta], using odometry as control input and a noisy range measurement to a known landmark at (5, 5) as the update. Compute the Jacobians by hand, then verify them numerically with finite differences.`,
    resourceIds: ["ros2-docs", "mit-ocw", "stanford-see"],
    questions: [
      { type: "output", prompt: "Complementary filter with alpha = 0.98, previous angle 10, gyro 2 deg/s, dt = 0.1 s, accel angle 12. What is the new angle?", code: "angle = alpha * (angle + gyro * dt) + (1 - alpha) * accel", options: ["10.0", "10.236", "11.96", "12.2"], answer: "10.236", explanation: "0.98 * (10 + 0.2) + 0.02 * 12 = 9.996 + 0.24 = 10.236." },
      { type: "mcq", prompt: "What does the EKF do to handle nonlinear models?", options: ["Linearizes them using Jacobians at the current estimate", "Replaces them with lookup tables", "Ignores nonlinearity", "Trains a neural network"], answer: "Linearizes them using Jacobians at the current estimate", explanation: "The EKF computes F = df/dx and H = dh/dx at each step to apply the linear Kalman equations." },
      { type: "truefalse", prompt: "In a complementary filter, the gyro is trusted over short time scales and the accelerometer over long time scales.", answer: "true", explanation: "Gyro integration is smooth but drifts; the accelerometer has no drift but is noisy, so it corrects slowly." },
      { type: "fill", prompt: "The ROS package that provides an EKF node for fusing odometry, IMU and GPS is robot_____.", answer: "localization", explanation: "robot_localization provides ekf_node and ukf_node." }
    ],
    flashcards: [
      { front: "Complementary filter formula?", back: "angle = alpha * (angle + gyro * dt) + (1 - alpha) * accel_angle, with alpha near 1." },
      { front: "EKF vs KF?", back: "EKF linearizes nonlinear process and measurement models with Jacobians; the KF assumes linear models." },
      { front: "Common fusion mistake?", back: "Double counting the same information, wrong frames or covariances, and unsynchronized timestamps." }
    ]
  },
  {
    skillId: "rob-simulation",
    title: "Robot Simulation: Gazebo, URDF and Simulated Sensors",
    objective: "Describe a robot in URDF and run it with simulated sensors in Gazebo to test software without hardware.",
    explanation: `**Simulation** lets you test control, perception and navigation code without hardware risk, and run it in CI. **Gazebo** is the standard open-source simulator for ROS 2, with physics, sensor models and worlds.

A robot is described with **URDF** (Unified Robot Description Format), an XML file of **links** (rigid bodies with visual, collision and inertial properties) and **joints** (connections: fixed, revolute, continuous, prismatic).

${"```"}xml
<robot name="tiny">
  <link name="base_link">
    <visual><geometry><box size="0.4 0.2 0.1"/></geometry></visual>
    <collision><geometry><box size="0.4 0.2 0.1"/></geometry></collision>
    <inertial><mass value="2.0"/>
      <inertia ixx="0.01" ixy="0" ixz="0" iyy="0.02" iyz="0" izz="0.02"/></inertial>
  </link>
  <link name="lidar_link"/>
  <joint name="lidar_joint" type="fixed">
    <parent link="base_link"/><child link="lidar_link"/>
    <origin xyz="0.1 0 0.08" rpy="0 0 0"/>
  </joint>
</robot>
${"```"}

Use **xacro** for macros and parameters. Publish the URDF with robot_state_publisher, which turns joint states into tf transforms. Simulated sensors (lidar, camera, IMU) are plugins that publish the same ROS message types as real drivers, bridged to ROS 2 with ros_gz_bridge. Commonly you set ${"`"}use_sim_time:=true${"`"} so nodes follow the simulator's /clock.

Useful checks: ${"`"}check_urdf robot.urdf${"`"} validates structure, and ${"`"}ros2 run tf2_tools view_frames${"`"} shows the tree.

Caveats: simulated physics and sensor noise are approximations. A controller that works in simulation can still fail on hardware, so add noise, latency and friction variation to narrow the sim-to-real gap.`,
    whyItMatters: "Teams ship robotics software faster and safer when most testing runs in simulation and CI. URDF and simulated sensors are also how perception and navigation stacks are developed before hardware exists.",
    estimatedMinutes: 60,
    exercise: `Use Docker (a ROS 2 image), no GPU needed for the URDF part.

1. Write the tiny URDF above, add a second link for a camera, and add a revolute joint for a simple pan axis.
2. Validate it with check_urdf (from urdfdom-py or liburdfdom-tools) and view the frame tree using robot_state_publisher plus tf2_tools view_frames.
3. Local part (Mac): render the URDF structure into a Python graph (parse the XML with xml.etree) and print each parent-child pair and joint type.
4. If you have a Linux machine or VM with graphics, spawn the robot in Gazebo and bridge a simulated lidar scan.

Done when: check_urdf passes, the parsed link-joint tree matches the frame tree, and you can list every link and its parent.`,
    advancedChallenge: `Convert the URDF to xacro with a parameter for wheel radius and a macro that instantiates left and right wheels. Add Gaussian noise parameters to a simulated lidar and compare scan statistics against a noise-free scan with ros2 topic echo or a rosbag.`,
    resourceIds: ["gazebo-docs", "ros2-docs", "docker-docs"],
    questions: [
      { type: "mcq", prompt: "What are the two main elements of a URDF?", options: ["Links and joints", "Nodes and topics", "Services and actions", "Packages and launch files"], answer: "Links and joints", explanation: "Links are rigid bodies; joints connect them in a tree." },
      { type: "truefalse", prompt: "In simulation, nodes should usually be started with use_sim_time set to true so they follow the simulator clock.", answer: "true", explanation: "This makes timestamps consistent with simulated time published on /clock." },
      { type: "fill", prompt: "The ROS node that publishes tf transforms from a URDF and joint states is robot_____ publisher.", answer: "state", explanation: "robot_state_publisher computes link transforms from the URDF and /joint_states." },
      { type: "mcq", prompt: "Which tool lets you write parameterized, reusable URDF with macros?", options: ["xacro", "rviz", "colcon", "rosbag"], answer: "xacro", explanation: "Xacro adds properties, math and macros on top of URDF XML." }
    ],
    flashcards: [
      { front: "What does a URDF describe?", back: "A robot's links (visual, collision, inertia) and joints (fixed, revolute, continuous, prismatic) as a kinematic tree." },
      { front: "What bridges Gazebo topics to ROS 2?", back: "ros_gz_bridge, which converts between Gazebo transport messages and ROS 2 messages." },
      { front: "What is the sim-to-real gap?", back: "Differences between simulated and real physics, sensors and latency that can make a controller fail on hardware." }
    ]
  },
  {
    skillId: "rob-computer-vision",
    title: "Computer Vision: Camera Model, OpenCV and Calibration",
    objective: "Apply the pinhole camera model and use OpenCV for basic image processing and calibration.",
    explanation: `A camera projects 3D points to 2D pixels. The **pinhole model** for a point (X, Y, Z) in the camera frame (Z forward) is:

u = fx * X / Z + cx
v = fy * Y / Z + cy

where fx, fy are focal lengths in pixels and (cx, cy) is the principal point. Example: fx = 500, cx = 320, X = 0.2 m, Z = 2 m gives u = 500 * 0.1 + 320 = 370. These values form the **intrinsic matrix K**. Real lenses add **distortion** (radial and tangential), which must be corrected. **Extrinsics** (rotation and translation) place the camera in the robot frame.

**Calibration** estimates K and distortion by viewing a known pattern, usually a chessboard, from many angles:

${"```"}python
import cv2, numpy as np
found, corners = cv2.findChessboardCorners(gray, (9, 6))
# collect object points and image points over 15+ images, then
rms, K, dist, rvecs, tvecs = cv2.calibrateCamera(obj_pts, img_pts, gray.shape[::-1], None, None)
undistorted = cv2.undistort(img, K, dist)
${"```"}

A reprojection RMS error below about 0.5 pixels is typically good.

Basic pipeline: capture, color convert (OpenCV loads **BGR**, not RGB), blur, threshold or edge detect (cv2.Canny), find contours, or detect features (ORB). Deep-learning detectors have largely replaced hand-built features for recognition, but geometry (calibration, undistortion, pose) remains essential.

Timestamps and exposure matter on moving robots: motion blur and rolling shutter distort images.`,
    whyItMatters: "Cameras are the cheapest rich sensor on a robot, and every vision model is only as good as its calibrated, correctly preprocessed input. BGR/RGB mixups and bad calibration are classic production bugs.",
    estimatedMinutes: 45,
    exercise: `Runs on your Mac with a webcam or sample images.

1. Install opencv-python and numpy. Print a chessboard pattern or display one on a second screen and capture about 15 photos from different angles with your webcam.
2. Detect corners with cv2.findChessboardCorners, refine with cornerSubPix, then run calibrateCamera.
3. Print K, distortion coefficients and the reprojection RMS error.
4. Undistort one image and save a side by side comparison.
5. Implement the pinhole projection by hand and compare it with cv2.projectPoints for a few 3D points.

Done when: RMS error is reported, your hand projection matches cv2.projectPoints to under 0.1 pixel, and the undistorted image shows straightened lines.`,
    advancedChallenge: `Detect ArUco markers with cv2.aruco, estimate each marker's pose with solvePnP using your calibrated K, and draw axes. Evaluate how accuracy varies with distance and viewing angle.`,
    resourceIds: ["opencv-docs", "mit-ocw"],
    questions: [
      { type: "output", prompt: "Pinhole projection with fx = 500, cx = 320, X = 0.2 m and Z = 2 m. What is the pixel column u?", code: "u = fx * X / Z + cx", options: ["320", "345", "370", "420"], answer: "370", explanation: "500 * 0.2 / 2 = 50, plus 320 gives 370." },
      { type: "mcq", prompt: "What channel order does OpenCV use by default when loading a color image?", options: ["BGR", "RGB", "RGBA", "YUV"], answer: "BGR", explanation: "cv2.imread returns BGR; convert with cv2.cvtColor before feeding RGB-expecting models." },
      { type: "truefalse", prompt: "Camera calibration estimates intrinsic parameters and lens distortion coefficients.", answer: "true", explanation: "Calibration yields the intrinsic matrix K and distortion coefficients used to undistort images." },
      { type: "fill", prompt: "The OpenCV function that detects the inner corners of a calibration board is cv2.find____Corners.", answer: "Chessboard", explanation: "cv2.findChessboardCorners locates the corner grid of a chessboard pattern." }
    ],
    flashcards: [
      { front: "Pinhole projection formula?", back: "u = fx * X / Z + cx, v = fy * Y / Z + cy." },
      { front: "Intrinsics vs extrinsics?", back: "Intrinsics: focal lengths, principal point, distortion (the camera itself). Extrinsics: the camera's pose relative to another frame." },
      { front: "Classic OpenCV gotcha?", back: "Images load as BGR, not RGB." }
    ]
  },
  {
    skillId: "rob-edge-ai",
    title: "Edge AI: Running Models on Jetson-Class Devices",
    objective: "Plan and measure a model deployment on an edge device under latency, memory and power budgets.",
    explanation: `**Edge AI** runs inference on the device, not in the cloud, because of latency, bandwidth, privacy and offline operation. Typical hardware: NVIDIA **Jetson** modules (Arm CPU plus an integrated GPU sharing unified memory), plus accelerators such as Coral Edge TPU or the NPU in a phone SoC.

Constraints differ from data centers:

- **Memory**: CPU and GPU share DRAM on Jetson, so model, buffers and the OS compete.
- **Power and thermals**: set a power mode (Jetson: ${"`"}sudo nvpmodel -m <mode>${"`"}, ${"`"}sudo jetson_clocks${"`"}) and watch throttling.
- **Latency budget**: a 30 FPS camera gives 33 ms for the whole pipeline.

Workflow: train in PyTorch, export to ONNX, build a **TensorRT engine on the device itself** (engines are hardware-specific), usually in FP16 or INT8, then run it from your application, for example a ROS 2 node subscribing to camera images.

${"```"}bash
trtexec --onnx=detector.onnx --saveEngine=detector.plan --fp16
sudo tegrastats        # live CPU, GPU, memory and power on Jetson
${"```"}

Pitfalls: preprocessing on the CPU (resize, color convert, normalize) often costs more than the model, so use GPU-accelerated or zero-copy paths where possible. Always benchmark the **entire pipeline** (capture to output), measure p99 latency, and test under sustained load for thermal throttling. Validate accuracy after quantization on representative data from your robot, not only on a public benchmark.

Budget arithmetic example: a 2 GB limit minus 700 MB OS and 300 MB app leaves 1 GB for model weights, activations and workspace.`,
    whyItMatters: "Robots and embedded AI products must meet frame deadlines within strict power and memory limits. This is the intersection of your embedded background with GPU and model optimization skills.",
    estimatedMinutes: 45,
    exercise: `Hardware-free planning exercise with CPU benchmarking.

1. Choose a model (MobileNetV2 or a small YOLO variant). Export to ONNX and benchmark with ONNX Runtime on your Mac CPU: median and p99 latency at batch 1 for 224x224 input.
2. Separately time the preprocessing pipeline (cv2 resize, BGR to RGB, normalize) and report its share of total time.
3. Write a one-page budget table for a hypothetical 30 FPS Jetson camera pipeline: capture, preprocess, inference, postprocess and publish, with a target time for each so the total is under 33 ms.
4. List which stages you would move to GPU and why.

Done when: you have measured latency percentiles, the preprocessing share, and a completed budget table with justification.`,
    advancedChallenge: `If you can borrow a Jetson, build the TensorRT engine on-device, record tegrastats during a 10 minute sustained run, and report the FPS and clock behavior before and after throttling. Otherwise, emulate thermal limits by restricting your CPU thread count and showing latency scaling.`,
    resourceIds: ["tensorrt-docs", "onnxruntime", "ros2-docs"],
    questions: [
      { type: "mcq", prompt: "Why should a TensorRT engine for a Jetson be built on (or for) that specific device and TensorRT version?", options: ["Engines are specific to GPU architecture and library version", "Jetson cannot run ONNX", "It must be built in Python 3.12", "Engines contain the device serial number only"], answer: "Engines are specific to GPU architecture and library version", explanation: "Kernel tuning depends on the target GPU, so engines are not portable across architectures or versions." },
      { type: "truefalse", prompt: "On a Jetson, CPU and GPU share the same physical DRAM.", answer: "true", explanation: "Jetson uses unified memory, so model and application memory budgets overlap." },
      { type: "output", prompt: "A camera runs at 30 FPS. About how many milliseconds does the whole pipeline have per frame?", code: "budget_ms = 1000 / 30", options: ["16 ms", "33 ms", "50 ms", "100 ms"], answer: "33 ms", explanation: "1000 / 30 is about 33.3 ms per frame." },
      { type: "fill", prompt: "The tool that prints live Jetson CPU, GPU, memory and power stats is ____.", answer: "tegrastats", explanation: "tegrastats reports utilization, memory and power on Jetson devices." }
    ],
    flashcards: [
      { front: "Why do edge deployments need full-pipeline benchmarks?", back: "Preprocessing, copies and postprocessing can dominate; model-only numbers hide the real frame time." },
      { front: "Typical edge optimization path?", back: "PyTorch to ONNX to TensorRT FP16 or INT8 on the device, then validate accuracy and latency under sustained load." },
      { front: "What is thermal throttling?", back: "The device lowers clocks when hot, reducing performance during long runs, so benchmark sustained load." }
    ]
  },
  {
    skillId: "rob-navigation",
    title: "Autonomous Navigation: Localization, Planning and Nav2",
    objective: "Explain the localize, plan and control pipeline of a mobile robot and the roles of costmaps and Nav2 components.",
    explanation: `Autonomous navigation answers three questions: **where am I** (localization), **where do I go and by which route** (planning), and **how do I follow it safely** (control).

- **Mapping and SLAM**: build a map (usually an occupancy grid) while estimating the robot pose. Packages: slam_toolbox, Cartographer.
- **Localization**: on a known map, estimate pose by matching lidar scans and odometry. Classic method: **AMCL**, a particle filter. The result provides the map -> odom transform (REP 105); odometry provides odom -> base_link.
- **Costmaps**: grids marking obstacles and an inflation zone around them. A **global costmap** supports planning, a **local costmap** supports reactive avoidance.
- **Global planner**: finds a path on the global costmap, using algorithms such as A* or Dijkstra.
- **Local controller**: tracks the path while avoiding dynamic obstacles (DWB, MPPI, Regulated Pure Pursuit).
- **Behaviors and recovery**: spin, back up, clear costmaps when stuck.

**Nav2** is the ROS 2 navigation stack. Components are **lifecycle nodes** (unconfigured, inactive, active) coordinated by a lifecycle manager, and the high-level logic is a **behavior tree** (BT Navigator) invoked through the ${"`"}NavigateToPose${"`"} action.

${"```"}bash
ros2 launch nav2_bringup tb3_simulation_launch.py
ros2 action send_goal /navigate_to_pose nav2_msgs/action/NavigateToPose "{pose: {header: {frame_id: map}, pose: {position: {x: 1.0, y: 0.5}}}}"
${"```"}

Typical failures: wrong TF tree, inaccurate odometry, stale sensor data, a costmap footprint that does not match the robot, and parameters tuned for another robot.`,
    whyItMatters: "Navigation ties together almost every earlier skill: frames, sensors, estimation, control and simulation. It is the integration test of a robotics engineer, and Nav2 is the common open-source baseline.",
    estimatedMinutes: 60,
    exercise: `Use a Linux VM or Docker image with a ROS 2 desktop environment (a TurtleBot3 simulation needs graphics, so a Linux VM or machine is easier than Docker on macOS).

1. Install Nav2 and TurtleBot3 simulation packages and launch the Nav2 simulation.
2. Set an initial pose in RViz and send a navigation goal.
3. Run ros2 topic echo and ros2 run tf2_tools view_frames to confirm the map -> odom -> base_link tree, and list the active lifecycle nodes with ros2 lifecycle nodes.
4. Local part (Mac, Python): implement A* on a 2D occupancy grid with 4-connectivity and test it on a grid with walls. Print path length and expanded node count.

Done when: the simulated robot reaches your goal (or, if no graphics, your A* finds the shortest path on a test grid and you can explain each Nav2 component's role).`,
    advancedChallenge: `Extend your A* with an inflation cost layer (cost decreasing with distance from obstacles) so paths keep clearance, then compare path length versus minimum clearance as you vary the inflation radius.`,
    resourceIds: ["nav2-docs", "ros2-docs", "gazebo-docs"],
    questions: [
      { type: "mcq", prompt: "Which algorithm is classically used by AMCL to localize on a known map?", options: ["Particle filter", "PID controller", "Kalman filter on GPS only", "Gradient boosting"], answer: "Particle filter", explanation: "AMCL (adaptive Monte Carlo localization) maintains weighted pose hypotheses (particles)." },
      { type: "truefalse", prompt: "In Nav2, the global planner computes a path on the global costmap and a local controller tracks it while avoiding nearby obstacles.", answer: "true", explanation: "Planner server produces the path; controller server follows it using the local costmap." },
      { type: "fill", prompt: "The ROS 2 action used to command Nav2 to drive to a goal pose is Navigate____Pose.", answer: "To", explanation: "The action is NavigateToPose (nav2_msgs/action/NavigateToPose)." },
      { type: "mcq", prompt: "Which transform does localization (such as AMCL) publish?", options: ["map -> odom", "odom -> base_link", "base_link -> lidar_link", "world -> camera"], answer: "map -> odom", explanation: "Localization corrects odometry drift via map -> odom, while wheel odometry or fusion publishes odom -> base_link." }
    ],
    flashcards: [
      { front: "Navigation's three questions?", back: "Where am I (localization), how do I get there (planning), how do I follow it safely (control)." },
      { front: "What is a costmap?", back: "A grid marking obstacles and an inflation margin around them, used by planners and controllers." },
      { front: "What are lifecycle nodes?", back: "Nodes with managed states (unconfigured, inactive, active) so a system can be brought up and down in order." }
    ]
  },
  {
    skillId: "rob-realtime",
    title: "Real-Time Robotics: Loop Timing, ros2_control and PREEMPT_RT",
    objective: "Measure control loop jitter and apply real-time practices on Linux and with ros2_control.",
    explanation: `A control loop is only as good as its **timing**. **Jitter** (variation in loop period) and **latency** (delay from event to response) degrade stability just like extra delay does. **Real-time** means deterministic deadlines, not speed.

Linux can be made much more deterministic:
- **PREEMPT_RT** patch set (mainline since 6.12) makes the kernel almost fully preemptible.
- Use a real-time scheduling policy such as ${"`"}SCHED_FIFO${"`"} with a priority, via ${"`"}sched_setscheduler${"`"} or ${"`"}chrt${"`"}.
- Lock memory with ${"`"}mlockall(MCL_CURRENT | MCL_FUTURE)${"`"} and pre-fault the stack to avoid page faults.
- **Never allocate, lock a contended mutex, log to disk or do blocking I/O** inside the loop. Use pre-allocated buffers and lock-free queues.
- Use absolute-time sleeps for fixed periods: ${"`"}clock_nanosleep(CLOCK_MONOTONIC, TIMER_ABSTIME, ...)${"`"}.
- Pin threads to isolated cores (${"`"}isolcpus${"`"}, ${"`"}taskset${"`"}).
- Measure latency with ${"`"}cyclictest${"`"}.

${"```"}cpp
timespec next; clock_gettime(CLOCK_MONOTONIC, &next);
while (running) {
  next.tv_nsec += 1000000;                 // 1 kHz
  if (next.tv_nsec >= 1000000000) { next.tv_nsec -= 1000000000; next.tv_sec++; }
  clock_nanosleep(CLOCK_MONOTONIC, TIMER_ABSTIME, &next, nullptr);
  control_step();                          // read, compute, write
}
${"```"}

**ros2_control** provides a real-time-friendly control framework: a **controller_manager** runs an update loop with **hardware interfaces** (read/write to actuators) and **controllers** (for example a joint trajectory controller or diff drive controller), with a fixed ${"`"}update_rate${"`"}. Real-time rules apply to the update loop, and non-real-time code (planning, logging) communicates through real-time-safe buffers.`,
    whyItMatters: "This is where your RTOS expertise is most valuable in robotics: making control loops deterministic on Linux or a microcontroller. Teams hiring for ros2_control and embedded robotics value engineers who can measure and eliminate jitter.",
    estimatedMinutes: 60,
    exercise: `Use a Linux machine or VM or Docker with a Linux kernel (on macOS, a Linux VM gives realistic scheduler behavior; absolute numbers are less meaningful than relative ones).

1. Write the C++ fixed-period loop above at 1 kHz that records the timestamp of each iteration to a pre-allocated array (no printing inside the loop) for 60 seconds.
2. After the run, compute period mean, standard deviation, 99.9th percentile and max jitter.
3. Run it normally, then with chrt -f 80 (needs privileges), then while stress-ng loads the CPU. Compare results.
4. Print a table of the three runs.

Done when: you have a table of jitter for each condition and can say which configuration improved the worst case, and why.`,
    advancedChallenge: `Add mlockall and pre-faulted stack, pin the thread to one core with sched_setaffinity, and re-measure. If you can run a PREEMPT_RT kernel, compare against a stock kernel using cyclictest with 1 minute runs under load.`,
    resourceIds: ["ros2-docs", "man7", "kernel-docs"],
    questions: [
      { type: "mcq", prompt: "Which approach gives a fixed-period loop with less accumulated drift?", options: ["clock_nanosleep with TIMER_ABSTIME to a computed next wake time", "sleep for the period after each iteration finishes", "A busy loop with no time source", "usleep(1000) only"], answer: "clock_nanosleep with TIMER_ABSTIME to a computed next wake time", explanation: "Absolute wake times do not accumulate the loop's own execution time and scheduling delays." },
      { type: "truefalse", prompt: "Calling malloc or writing to a log file inside a hard real-time control loop is good practice.", answer: "false", explanation: "Allocation and blocking I/O have unbounded latency. Pre-allocate and hand data off through lock-free buffers." },
      { type: "fill", prompt: "The Linux real-time scheduling policy that runs a task until it blocks or is preempted by a higher priority is SCHED_____.", answer: "FIFO", explanation: "SCHED_FIFO is the fixed-priority first-in-first-out real-time policy." },
      { type: "mcq", prompt: "Which tool is commonly used to measure Linux scheduling latency?", options: ["cyclictest", "top", "nm", "valgrind"], answer: "cyclictest", explanation: "cyclictest measures wake-up latency, usually under load, to characterize real-time behavior." }
    ],
    flashcards: [
      { front: "What does real-time mean?", back: "Meeting deadlines deterministically (bounded latency and jitter), not necessarily running fast." },
      { front: "Name four rules for code inside a real-time loop.", back: "No dynamic allocation, no blocking I/O or unbounded locks, memory locked and pre-faulted, absolute-time periodic wakeups." },
      { front: "What is ros2_control?", back: "A framework with a controller_manager running a fixed-rate loop between hardware interfaces and controllers." }
    ]
  },
  {
    skillId: "rob-embedded-ml",
    title: "Embedded Machine Learning: TinyML and Microcontroller Inference",
    objective: "Budget memory and compute for an ML model on a microcontroller and describe the quantized deployment flow.",
    explanation: `**Embedded ML (TinyML)** runs models on microcontrollers with tens to hundreds of KB of RAM and under 1 to 2 MB of flash, often at milliwatts. Typical tasks: keyword spotting, anomaly detection on vibration or IMU data, gesture recognition, simple vision.

Flow: train in PyTorch or TensorFlow, apply **full-integer INT8 quantization**, convert to a flatbuffer (LiteRT, formerly TensorFlow Lite), embed it as a C array, and run with **LiteRT for Microcontrollers** (TFLM) or a vendor library (CMSIS-NN kernels on Arm Cortex-M).

Budgeting:
- **Flash** holds weights. Parameters times bytes per parameter: 250,000 INT8 parameters is about 250 KB.
- **RAM** holds activations in a **tensor arena**, a statically allocated buffer you size yourself, plus stack and buffers. Peak activation memory (largest simultaneous live tensors), not just model size, drives the arena size.
- **Compute** is counted in MACs (multiply-accumulates). A Cortex-M4 at 80 MHz doing about 1 MAC per 2 cycles with CMSIS-NN has roughly 40 million MAC/s, so a model with 4 million MACs takes about 100 ms.

${"```"}cpp
constexpr int kArenaSize = 40 * 1024;
alignas(16) static uint8_t tensor_arena[kArenaSize];
// interpreter = tflite::MicroInterpreter(model, resolver, tensor_arena, kArenaSize);
// interpreter.AllocateTensors();  // fails if the arena is too small
${"```"}

No heap, no dynamic allocation after init, a small set of supported ops (register only the ops you need to save flash). Prefer small architectures (depthwise-separable convolutions), reduce input resolution, and quantize aggressively. Always validate on-device accuracy against the host reference, and measure real inference time and energy.`,
    whyItMatters: "This is where your C++ and RTOS skills meet ML: deploying sensing intelligence on battery-powered devices with strict deadlines and no OS to hide behind. It is a distinctive profile for edge AI and robotics roles.",
    estimatedMinutes: 45,
    exercise: `No hardware needed.

1. Train a tiny Keras or PyTorch model (for example a 3-layer MLP or small 1D conv on a toy dataset such as sklearn digits).
2. Compute parameter count and size at FP32 and INT8, and estimate MACs per inference by hand for each layer.
3. Convert to INT8 (TensorFlow Lite converter with a representative dataset, or PyTorch static quantization) and compare accuracy to FP32 on the test set.
4. Write a budget table for a target MCU with 256 KB RAM and 1 MB flash: weights size, estimated arena, remaining RAM, and estimated inference time at 80 MHz.

Done when: you have the size reduction, accuracy drop, and a budget table showing the model fits (or what you would shrink if it does not).`,
    advancedChallenge: `Use xxd -i to convert the .tflite file to a C array and write a host-side C++ program that includes the array and runs it with the LiteRT Micro interpreter on your Mac, comparing output with the Python interpreter for 100 inputs.`,
    resourceIds: ["tflite-micro", "arm-developer", "embedded-artistry"],
    questions: [
      { type: "output", prompt: "A model has 250,000 parameters stored as INT8. About how many KB of flash do the weights need?", code: "bytes = params * 1  # INT8", options: ["25 KB", "250 KB", "1000 KB", "2500 KB"], answer: "250 KB", explanation: "250,000 parameters at 1 byte each is about 250 KB (ignoring small overheads)." },
      { type: "mcq", prompt: "What determines the size of the tensor arena in TinyML?", options: ["Peak live activation memory during inference", "The number of Python imports", "The total flash size", "The compiler version"], answer: "Peak live activation memory during inference", explanation: "The arena holds intermediate tensors, so peak simultaneous activations drive its size." },
      { type: "truefalse", prompt: "TinyML runtimes on microcontrollers typically avoid dynamic memory allocation after initialization.", answer: "true", explanation: "A statically allocated arena avoids fragmentation and keeps behavior deterministic." },
      { type: "fill", prompt: "CMSIS-___ provides optimized neural network kernels for Arm Cortex-M.", answer: "NN", explanation: "CMSIS-NN supplies optimized INT8 and INT16 NN kernels for Cortex-M." }
    ],
    flashcards: [
      { front: "Where do weights and activations live on an MCU?", back: "Weights in flash (read-only). Activations in a statically allocated tensor arena in RAM." },
      { front: "Why INT8 for TinyML?", back: "It cuts model size 4x versus FP32, uses faster integer math and fits MCU kernels like CMSIS-NN." },
      { front: "How do you estimate inference time?", back: "Count MACs per inference and divide by the device's effective MACs per second, then verify by measurement." }
    ]
  }
];
