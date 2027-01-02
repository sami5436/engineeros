import type { DrillUnitSeed } from "../types";

export const roboticsDrill: DrillUnitSeed[] = [
  {
    skillId: "rob-architecture",
    levels: [
      [
        {
          teach:
            "A robot is a machine that repeats one cycle: it **senses** the world (cameras, encoders, distance sensors), **plans** what to do (decide a path or a speed), and **acts** (spin motors). This is called **sense-plan-act**.\n\nThink of walking across a room: your eyes sense, your brain plans, your legs act, and then you look again. The loop never stops.",
          question: {
            type: "mcq",
            prompt: "A robot reads its wheel encoders. Which stage of sense-plan-act is that?",
            options: ["Sense", "Plan", "Act", "Learn"],
            answer: "Sense",
            explanation: "Reading a sensor is sensing. Planning is deciding what to do with that data, and acting is commanding the motors.",
          },
        },
        {
          teach:
            "The three stages need different amounts of data and different speeds. The robot does not run them as one big function. It splits the software into **layers**: low-level code talks to motors and sensors, middle code does things like balance and speed control, high-level code picks goals.\n\nEach layer only talks to its neighbors, so you can change one without rewriting the rest.",
          question: {
            type: "truefalse",
            prompt: "Splitting robot software into layers lets you change one layer without rewriting all the others.",
            answer: "true",
            explanation: "Layers hide details behind clean boundaries. Swapping a motor driver should not force a rewrite of the goal-picking code.",
          },
        },
        {
          teach:
            "Layers also run at different speeds. A motor-control loop might run 1000 times per second because a wheel can spin out of control in milliseconds. A path planner might run once or twice per second because the goal changes slowly.\n\nRule of thumb: **the closer a layer is to the hardware, the faster and more time-critical it is.**",
          question: {
            type: "mcq",
            prompt: "Which layer most likely runs fastest?",
            options: ["Motor speed control", "Route planning to a far room", "Choosing the next mission goal", "Showing status on a screen"],
            answer: "Motor speed control",
            explanation: "Motors react in milliseconds, so their loop must be fast. Goals and route planning change slowly and can run at a few hertz.",
          },
        },
        {
          teach:
            "A **real-time boundary** is the line between code that must always finish on time and code that may be late. A motor loop that misses its schedule can make a robot jerk or crash. A path planner that takes an extra second is merely slow.\n\nSo robots usually keep the time-critical part small and simple, and put the heavy, flexible work on the other side of the boundary.",
          question: {
            type: "mcq",
            prompt: "Why keep the time-critical code small and simple?",
            options: ["It is easier to guarantee it always finishes on time", "Small functions always run faster than large ones, whatever they do", "Planners cannot be written in C++", "Motors only accept small programs"],
            answer: "It is easier to guarantee it always finishes on time",
            explanation: "Less code means fewer ways to run late. The size of the code has no direct effect on memory use being zero, and language is not the reason.",
          },
        },
      ],
      [
        {
          teach:
            "A common split on real robots: a **microcontroller** runs the fast, hard-deadline loops (motor control, reading encoders) and a more powerful **computer** (like a Linux single-board computer) runs the heavy work (vision, planning). They talk over a link such as UART, CAN, or USB.\n\nThe microcontroller keeps the robot safe even if the big computer is busy or restarts.",
          question: {
            type: "mcq",
            prompt: "Why put motor control on a microcontroller instead of the main Linux computer?",
            options: ["It can meet tight timing deadlines reliably", "Linux cannot send any signals to motors", "It has a faster processor than the Linux computer", "It removes the need for sensors"],
            answer: "It can meet tight timing deadlines reliably",
            explanation: "A microcontroller running simple loops has predictable timing. Linux can drive motors, but busy general-purpose scheduling makes tight deadlines harder to guarantee.",
          },
        },
        {
          teach:
            "Software on the big computer is split into small programs that exchange **messages**. One program publishes camera images, another reads them and publishes obstacles, another reads obstacles and publishes velocity commands.\n\nThis is the **publish and subscribe** idea. A sender does not know who listens, so you can add, remove, or replace a program without touching the others.",
          question: {
            type: "truefalse",
            prompt: "In publish and subscribe, the sender must know exactly which programs will receive its messages.",
            answer: "false",
            explanation: "The sender just publishes. Receivers subscribe on their own, which is exactly what makes parts easy to swap.",
          },
        },
        {
          teach:
            "Control is often drawn as a **pipeline**: sensor data flows through perception, then estimation, then planning, then control, then actuators. Each stage has an input and an output type.\n\n```text\ncamera -> perception -> obstacles\nobstacles -> planner -> path\npath -> controller -> wheel speeds\n```\n\nWriting down these inputs and outputs first tells you what each piece must provide.",
          question: {
            type: "mcq",
            prompt: "In the pipeline above, what does the controller take as input?",
            options: ["A path", "Raw camera pixels", "Obstacles", "Wheel speeds"],
            answer: "A path",
            explanation: "The planner produces a path and the controller turns it into wheel speeds. Wheel speeds are the controller's output, not its input.",
          },
        },
        {
          teach:
            "Every layer needs a **safety net**. A common one is a **watchdog**: if the microcontroller does not receive a fresh command within a set time, it stops the motors.\n\nWithout it, if the planner crashes while the last command was \"drive forward\", the robot keeps driving. Stopping is usually the safe default.",
          question: {
            type: "fill",
            prompt: "If commands stop arriving, the motor controller should usually do what?",
            answer: "stop|stop the motors|halt|stop motors",
            explanation: "A stale \"drive forward\" command is dangerous. Stopping on silence is the safe default, which is the whole point of a watchdog.",
          },
        },
      ],
      [
        {
          teach:
            "Sense-plan-act has a known weakness: if planning is slow, the robot acts on an out-of-date picture of the world. Fast **reactive** behaviors fix this, such as an emergency stop that runs in the low layer and does not wait for the planner.\n\nMany robots mix both: deliberate planning on top for goals, quick reflexes underneath for safety.",
          question: {
            type: "mcq",
            prompt: "Why add a reactive emergency stop below the planner?",
            options: ["The planner may be too slow to react to a sudden obstacle", "The planner cannot read sensors", "Reflexes are always smarter than plans", "It lets the robot skip sensing"],
            answer: "The planner may be too slow to react to a sudden obstacle",
            explanation: "A slow planner acts on old data. A reflex in a fast low layer reacts first. Reflexes are quick, not smarter.",
          },
        },
        {
          teach:
            "Delay accumulates across the pipeline. Suppose the camera takes 30 ms to deliver a frame, perception takes 50 ms, planning takes 20 ms. The motors act on a world that is **100 ms old**. At 1 m/s the robot has already moved 10 cm.\n\nThis is **latency**: the time from the world changing to the robot responding. You budget it stage by stage.",
          question: {
            type: "output",
            prompt: "A robot drives at 2 m/s with a total pipeline latency of 150 ms. How far does it move before its response takes effect?",
            code: "speed = 2.0     # m/s\nlatency = 0.150 # s\ndistance = speed * latency",
            options: ["0.3 m", "3.0 m", "0.03 m", "13.3 m"],
            answer: "0.3 m",
            explanation: "Distance is speed times time: 2.0 times 0.150 is 0.3 m. The other values come from mixing up the units or the operation.",
          },
        },
        {
          teach:
            "Not every message should be treated the same. A **stream** like lidar scans is sent constantly and old scans are useless, so dropping one is fine. A **command** like \"stop\" must not be silently lost.\n\nWhen designing the boundaries between layers, decide for each message: how often does it arrive, how old can it be, and what happens if it is lost?",
          question: {
            type: "mcq",
            prompt: "Which message is the worst one to drop silently?",
            options: ["An emergency stop command", "One lidar scan out of a hundred", "A debug log line", "An old camera frame"],
            answer: "An emergency stop command",
            explanation: "A stop is a one-off command whose loss is dangerous. A single scan or old frame is replaced by newer data anyway.",
          },
        },
        {
          teach:
            "A frequent beginner mistake is putting blocking work inside the fast loop: a file write, a network call, a big memory allocation. Any of these can take unpredictable time and make the loop miss its deadline.\n\nKeep the fast loop to: read inputs, compute, write outputs. Move slow things into another thread or the other side of the boundary and hand over results through a queue.",
          question: {
            type: "mcq",
            prompt: "Which line is the worst thing to put inside a 1 kHz motor control loop?",
            options: ["Writing a log entry to a file on disk", "Reading an encoder value", "Computing a speed error from two encoder readings", "Setting a motor output"],
            answer: "Writing a log entry to a file on disk",
            explanation: "Disk writes can block for an unpredictable time. The other three are short, bounded operations that belong in the loop.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rob-ros2",
    levels: [
      [
        {
          teach:
            "**ROS 2** (Robot Operating System 2) is not an operating system. It is a set of libraries and tools for building robot software out of small programs that talk to each other. It runs on top of Linux.\n\nThe small programs are called **nodes**. One node might read a camera, another might drive motors. Each does one job, which keeps code simple and reusable.",
          question: {
            type: "mcq",
            prompt: "What is a node in ROS 2?",
            options: ["A small program that does one job", "A type of sensor", "A kind of motor driver chip", "A file format for maps"],
            answer: "A small program that does one job",
            explanation: "A node is a running program in a ROS 2 system. It is software, not hardware, and not a file format.",
          },
        },
        {
          teach:
            "Nodes share data through **topics**. A topic is a named channel, like `/camera/image` or `/cmd_vel`. A node that sends on it is a **publisher**. A node that listens is a **subscriber**.\n\nMany publishers and many subscribers can share one topic. The publisher does not know or care who is listening.",
          question: {
            type: "mcq",
            prompt: "A node listens to messages on `/scan`. What is that node called with respect to the topic?",
            options: ["Subscriber", "Publisher", "Server", "Client"],
            answer: "Subscriber",
            explanation: "Nodes that receive messages from a topic are subscribers. Publishers send them.",
          },
        },
        {
          teach:
            "Every topic carries one **message type**, which is a fixed structure of fields. For example, `geometry_msgs/msg/Twist` holds a linear velocity and an angular velocity, and robots commonly receive it on `/cmd_vel` to be told how to move.\n\nThe type is the contract: if you subscribe, you know exactly what fields you will get.",
          question: {
            type: "truefalse",
            prompt: "A topic carries one fixed message type that publishers and subscribers agree on.",
            answer: "true",
            explanation: "The shared type is what lets independent nodes understand each other without sharing any other code.",
          },
        },
        {
          teach:
            "Topics are one-way and continuous, which is wrong for \"do this once and tell me the result\". For that ROS 2 has **services**: a **client** sends a request, a **server** sends back one response, like a function call between nodes.\n\nFor long jobs that need progress updates, there are **actions**, such as \"drive to this point\" with feedback along the way.",
          question: {
            type: "mcq",
            prompt: "Which ROS 2 tool fits \"navigate to the kitchen and keep me updated on progress\"?",
            options: ["Action", "Topic with one message", "Parameter", "Service with no response"],
            answer: "Action",
            explanation: "Actions are made for long-running goals with feedback. A service returns one answer and has no progress updates.",
          },
        },
      ],
      [
        {
          teach:
            "You can explore a running system from the terminal. These commands are part of the `ros2` tool:\n\n```bash\nros2 node list\nros2 topic list\nros2 topic echo /cmd_vel\nros2 topic hz /scan\n```\n\n`echo` prints messages as they arrive and `hz` measures how often they come. These are the first things you reach for when something is wrong.",
          question: {
            type: "mcq",
            prompt: "Which command shows how often messages arrive on `/scan`?",
            options: ["ros2 topic hz /scan", "ros2 node list", "ros2 topic list", "ros2 topic echo /cmd_vel"],
            answer: "ros2 topic hz /scan",
            explanation: "`hz` reports the rate. `list` only names things and `echo` prints content rather than a rate.",
          },
        },
        {
          teach:
            "Here is a minimal Python node using `rclpy`, the ROS 2 Python library. It publishes a text message on a topic called `chatter`, driven by a timer:\n\n```python\nimport rclpy\nfrom rclpy.node import Node\nfrom std_msgs.msg import String\n\nclass Talker(Node):\n    def __init__(self):\n        super().__init__('talker')\n        self.pub = self.create_publisher(String, 'chatter', 10)\n        self.create_timer(1.0, self.tick)\n    def tick(self):\n        self.pub.publish(String(data='hi'))\n```\n\nThe `10` is the queue depth, meaning how many unsent messages can wait. The timer calls `tick` once per second.",
          question: {
            type: "mcq",
            prompt: "How often does `tick` publish a message in the node above?",
            options: ["Once per second", "Ten times per second", "Once, then stops", "Only when someone subscribes"],
            answer: "Once per second",
            explanation: "The timer period is 1.0 seconds. The `10` is the publisher queue depth, not a rate.",
          },
        },
        {
          teach:
            "A node that does work only when something happens needs to be kept alive. `rclpy.spin(node)` runs the node's **callbacks** (the functions for timers and subscriptions) in a loop until you shut the program down.\n\n```python\ndef main():\n    rclpy.init()\n    rclpy.spin(Talker())\n    rclpy.shutdown()\n```\n\nWithout `spin`, the program would create the node, then reach the end of `main` and exit immediately. No timer would fire and no subscription would ever receive a message, so the node would look alive in your code but do nothing.",
          question: {
            type: "mcq",
            prompt: "What happens if you create a node but never call `rclpy.spin`?",
            options: ["Its callbacks never run", "The node runs but slower", "ROS 2 spins it automatically", "Only subscriptions fail, timers work"],
            answer: "Its callbacks never run",
            explanation: "Spin is what services timers and subscriptions. Without it the program ends and no callback fires, including timers.",
          },
        },
        {
          teach:
            "You rarely run nodes one by one. A **launch file** starts a whole group at once and sets their options. A **parameter** is a named setting a node reads at startup, like a speed limit, so you can change behavior without editing code.\n\n```bash\nros2 launch my_robot bringup.launch.py\nros2 param set /talker some_param 5\n```",
          question: {
            type: "fill",
            prompt: "What do you call a named setting a node reads, so you can change behavior without editing code?",
            answer: "parameter|param|a parameter",
            explanation: "Parameters are the standard way to configure nodes. A topic carries data between nodes rather than configuring one.",
          },
        },
      ],
      [
        {
          teach:
            "**QoS** (Quality of Service) policies control how messages are delivered. Two matter most. **Reliability**: `reliable` retries until delivered, `best effort` does not retry. **Durability**: `volatile` gives a late subscriber nothing old, `transient local` gives it the last message.\n\nSensor streams usually want best effort, because retries add delay to data that is stale anyway.",
          question: {
            type: "mcq",
            prompt: "Which reliability setting suits a fast lidar stream where old scans are useless?",
            options: ["Best effort", "Reliable", "Transient local", "Durable forever"],
            answer: "Best effort",
            explanation: "Retrying a stale scan wastes bandwidth and adds delay. Transient local is a durability setting, not reliability.",
          },
        },
        {
          teach:
            "QoS must be **compatible** between publisher and subscriber. A subscriber asking for `reliable` cannot get data from a `best effort` publisher, so the connection silently never forms. A `best effort` subscriber can receive from a `reliable` publisher.\n\nThis is a classic puzzle: both nodes are running, the topic is listed, but no data arrives.",
          question: {
            type: "mcq",
            prompt: "A publisher is `best effort` and a subscriber requests `reliable`. What happens?",
            options: ["No messages are delivered between them", "Messages arrive but may be lost", "ROS 2 upgrades the publisher", "The subscriber gets every message twice"],
            answer: "No messages are delivered between them",
            explanation: "A reliable request cannot be satisfied by a best effort offer, so they do not connect. The mismatch is the cause of the silence.",
          },
        },
        {
          teach:
            "ROS 2 uses **DDS** (Data Distribution Service) underneath. It is the middleware that discovers nodes on the network and moves messages, with no central master process. Nodes on the same network and the same **domain ID** find each other automatically.\n\nSet `ROS_DOMAIN_ID` to separate groups of robots sharing one network, so they do not see each other's topics.",
          question: {
            type: "truefalse",
            prompt: "ROS 2 requires a central master process that every node must connect to.",
            answer: "false",
            explanation: "That was true for ROS 1. ROS 2 uses DDS peer discovery, so there is no single master to fail.",
          },
        },
        {
          teach:
            "A callback that runs too long blocks other callbacks in the same executor. If a subscription callback spends 200 ms computing, timers and other subscriptions on that node wait.\n\nOptions: keep callbacks short, use **callback groups** and a multi-threaded executor to run some in parallel, or hand heavy work to a separate thread. Parallel callbacks then need care with shared data.",
          question: {
            type: "mcq",
            prompt: "Why might a timer on a node fire late?",
            options: ["Another callback on the same executor is taking a long time", "Timers only fire when topics are empty", "DDS pauses all timers every second", "Publishers need to be restarted"],
            answer: "Another callback on the same executor is taking a long time",
            explanation: "A single-threaded executor runs one callback at a time, so a slow callback delays all the rest.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rob-sensors-actuators",
    levels: [
      [
        {
          teach:
            "A robot interacts with the world through two kinds of parts. **Sensors** measure something and give you numbers. **Actuators** turn numbers into physical action, such as a motor spinning.\n\nSensors are the robot's senses and actuators are its muscles. Every robot program is, at the core, reading sensors and commanding actuators.",
          question: {
            type: "mcq",
            prompt: "Which of these is an actuator?",
            options: ["A motor", "A camera", "A lidar", "An encoder"],
            answer: "A motor",
            explanation: "Actuators cause motion. Cameras, lidars, and encoders all measure and report, so they are sensors.",
          },
        },
        {
          teach:
            "An **encoder** counts how far a wheel or motor shaft has turned. It produces pulses, or **ticks**, as the shaft rotates, for example 1000 ticks per full turn.\n\nIf you know the wheel's size, ticks become distance. More ticks per turn means finer resolution. Counting ticks over time tells you the wheel's speed.",
          question: {
            type: "mcq",
            prompt: "A wheel encoder gives 500 ticks per turn. The count rises by 250. How far did the wheel turn?",
            options: ["Half a turn", "A quarter turn", "One full turn", "Two turns"],
            answer: "Half a turn",
            explanation: "250 is half of 500, so the wheel turned half a turn. A quarter turn would be 125 ticks.",
          },
        },
        {
          teach:
            "An **IMU** (inertial measurement unit) measures motion of the robot body itself. An **accelerometer** measures acceleration and a **gyroscope** measures how fast it is rotating (angular velocity).\n\nA gyro tells you \"I am turning at 30 degrees per second\". It does not directly tell you the current angle. To get an angle you must add up the rotation rate over time.",
          question: {
            type: "mcq",
            prompt: "What does a gyroscope measure directly?",
            options: ["Rotation rate", "Absolute heading angle", "Distance traveled", "Wheel position"],
            answer: "Rotation rate",
            explanation: "A gyro reports angular velocity. The angle is something you compute by adding it up over time.",
          },
        },
        {
          teach:
            "**Lidar** measures distance by shooting laser pulses and timing how long the light takes to bounce back. A spinning lidar sweeps around and returns a ring of distances, called a **scan**. A **camera** returns a grid of colored pixels, which holds much more detail but needs more processing.\n\nLidar gives distance directly. A normal camera does not.",
          question: {
            type: "truefalse",
            prompt: "A single normal camera image directly gives the distance to every object in view.",
            answer: "false",
            explanation: "A plain image has colors and brightness only. Distance has to be estimated, or measured by other sensors such as lidar or depth cameras.",
          },
        },
      ],
      [
        {
          teach:
            "A motor cannot be driven straight from a microcontroller pin because pins supply very little current. A **motor driver** sits between them: your code sends a small signal and the driver switches the larger power from the battery.\n\nThe most common signal is **PWM** (pulse width modulation): the pin switches on and off fast, and the fraction of time it is on, the **duty cycle**, sets the average power.",
          question: {
            type: "fill",
            prompt: "A PWM signal is on 25% of the time. What is its duty cycle?",
            answer: "25%|25|25 percent",
            explanation: "Duty cycle is the fraction of time the signal is high. A higher duty cycle means more average power to the motor.",
          },
        },
        {
          teach:
            "Different motors suit different jobs. A **DC motor** spins freely and is controlled with PWM and usually an encoder. A **servo** holds a commanded angle using built-in feedback. A **stepper** moves in fixed small steps and can hold position without feedback, if it does not lose steps.\n\nPick by the job: continuous rotation, a specific angle, or precise open-loop positioning.",
          question: {
            type: "mcq",
            prompt: "You need a small arm joint that holds a commanded angle. Which actuator fits most directly?",
            options: ["Servo", "Plain DC motor with no sensor", "Lidar", "Gyroscope"],
            answer: "Servo",
            explanation: "A servo includes its own angle feedback and aims for the commanded angle. A plain DC motor does not know its position.",
          },
        },
        {
          teach:
            "Sensor readings arrive as raw numbers that need **scaling** and **units**. An IMU driver may give raw integer counts, and the datasheet tells you how many counts equal one unit, for example per degree per second.\n\n```c\nfloat dps = raw_gyro / SENSITIVITY; // counts -> degrees per second\n```\n\nSkipping this step is a common reason a robot turns the wrong amount.",
          question: {
            type: "mcq",
            prompt: "Where do you find the scale factor to convert raw gyro counts to degrees per second?",
            options: ["The sensor's datasheet", "The motor driver's PWM setting", "The lidar scan", "The battery voltage"],
            answer: "The sensor's datasheet",
            explanation: "The datasheet lists sensitivity for each range setting. Nothing else about the robot defines how that chip encodes values.",
          },
        },
        {
          teach:
            "Sensors talk to the controller over buses. **I2C** uses two wires and many devices share it by address. **SPI** is faster, with a select line per device. **UART** is a simple two-wire serial link. **CAN** is a robust bus common for motor controllers.\n\nFor a first IMU, I2C or SPI is typical.",
          question: {
            type: "mcq",
            prompt: "Several sensors share the same two wires and are told apart by address. Which bus is that?",
            options: ["I2C", "UART", "PWM", "SPI with one device"],
            answer: "I2C",
            explanation: "I2C devices share two wires and each has an address. PWM is an output signal, not a sensor bus.",
          },
        },
      ],
      [
        {
          teach:
            "Every sensor has **noise** (random jitter), **bias** (a constant offset), and **drift** (an offset that slowly changes). A gyro sitting still might read 0.5 degrees per second instead of zero. That is bias. Adding it up over a minute gives about 30 degrees of false rotation.\n\nThis is why you calibrate a stationary sensor at startup and subtract the average.",
          question: {
            type: "output",
            prompt: "A still gyro has a constant bias of 0.5 deg/s. Integrating over 60 s, how much false angle accumulates?",
            code: "bias = 0.5   # deg/s\nt = 60       # s\nerror = bias * t",
            options: ["30 degrees", "0.5 degrees", "120 degrees", "3 degrees"],
            answer: "30 degrees",
            explanation: "A constant error integrated over time grows linearly: 0.5 times 60 is 30. It does not stay at 0.5.",
          },
        },
        {
          teach:
            "Encoders have a second trap: **quadrature** encoders output two signals offset in phase so you can tell the direction of rotation, not only the count. A single-channel encoder counts ticks but cannot tell forward from backward.\n\nAlso beware counter **overflow**. A 16-bit hardware counter wraps from 65535 to 0, so you must compute the difference between readings with wraparound in mind.",
          question: {
            type: "mcq",
            prompt: "Why use a quadrature encoder instead of a single-channel one?",
            options: ["It can tell the direction of rotation", "It has no noise at all", "It does not need a wheel", "It never overflows"],
            answer: "It can tell the direction of rotation",
            explanation: "Two phase-offset signals reveal which way the shaft turns. Quadrature does not remove noise or counter wraparound.",
          },
        },
        {
          teach:
            "Lidar and cameras fail in specific ways. Lidar can miss **glass** and very dark or shiny surfaces, and it can see through light rain or dust as false points. Cameras struggle in low light, glare, and motion blur, and their **exposure** can change between frames.\n\nNo single sensor is trustworthy in every condition, which is why robots combine several.",
          question: {
            type: "mcq",
            prompt: "A robot drives into a glass door. Which explanation is most plausible?",
            options: ["The lidar pulses passed through or reflected poorly off the glass", "Lidar cannot measure distance at all", "The wheel encoders slipped, so the lidar reported the wrong distance", "The gyro was in the wrong units"],
            answer: "The lidar pulses passed through or reflected poorly off the glass",
            explanation: "Glass is a known weakness for lidar. Lidar measures distance fine on most surfaces, so the \"cannot measure\" option is too extreme.",
          },
        },
        {
          teach:
            "Actuators have limits you must respect: a motor has a maximum current, a driver can overheat, and commanding a sudden full-speed reversal can damage gears or brown out the battery.\n\nGood practice is to **clamp** commands to a safe range and **ramp** changes gradually instead of jumping. The clamp is the last line of defense after the controller above it.",
          question: {
            type: "truefalse",
            prompt: "Clamping motor commands to a safe range is unnecessary if the controller is well tuned.",
            answer: "false",
            explanation: "Bugs, noisy sensors, and unexpected inputs can still produce extreme commands. The clamp protects the hardware regardless of the controller above it.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rob-coordinate-systems",
    levels: [
      [
        {
          teach:
            "To say where something is, you need a reference. A **coordinate frame** is a reference point (the **origin**) plus directions for the axes. \"The cup is 0.5 m ahead\" only makes sense relative to something, and that something is a frame.\n\nA robot has many frames: the world, the robot body, each sensor, each arm joint.",
          question: {
            type: "mcq",
            prompt: "What does a coordinate frame consist of?",
            options: ["An origin and axis directions", "Only a distance in meters", "The position of every object in the room", "A list of motors"],
            answer: "An origin and axis directions",
            explanation: "A position is only meaningful relative to an origin and axis directions. A bare number or a list of parts defines no reference.",
          },
        },
        {
          teach:
            "The same point has **different coordinates in different frames**. If a lidar sits 0.3 m in front of the robot's center, an object 2 m ahead of the lidar is 2.3 m ahead of the robot center (when both frames point the same way).\n\nConverting a point from one frame to another is called a **transform**.",
          question: {
            type: "output",
            prompt: "The lidar is 0.3 m forward of the robot center, axes aligned. An object is 2.0 m forward in the lidar frame. How far forward is it in the robot frame?",
            code: "lidar_offset_x = 0.3\nobject_in_lidar_x = 2.0\nobject_in_robot_x = object_in_lidar_x + lidar_offset_x",
            options: ["2.3 m", "1.7 m", "2.0 m", "0.6 m"],
            answer: "2.3 m",
            explanation: "The lidar is already 0.3 m ahead of the center, so its 2.0 m reading adds to that. Subtracting would be right only if the lidar were behind the center.",
          },
        },
        {
          teach:
            "Robots follow a common convention for axes: **x forward, y left, z up**. This is a right-handed system. Angles about z are called **yaw**: turning left (counter-clockwise seen from above) is positive.\n\nUsing the same convention everywhere avoids a whole class of bugs where something moves the right amount in the wrong direction.",
          question: {
            type: "mcq",
            prompt: "With x forward, y left, z up, a robot turns left in place. Which angle changes?",
            options: ["Yaw (rotation about z)", "Rotation about x", "Rotation about y", "None, only position changes"],
            answer: "Yaw (rotation about z)",
            explanation: "Turning in the ground plane rotates about the vertical z axis, which is yaw.",
          },
        },
        {
          teach:
            "A **pose** is position plus orientation. For a robot on flat ground, the pose is three numbers: `x`, `y`, and heading angle `theta`. Being at (2, 1) facing east is a different pose from (2, 1) facing north.\n\nIn 3D, a pose has six numbers: three for position and three for rotation.",
          question: {
            type: "mcq",
            prompt: "How many numbers describe a robot's pose on flat ground (2D)?",
            options: ["Three", "Two", "Four", "Six, as in 3D"],
            answer: "Three",
            explanation: "x, y, and a heading angle. Two numbers give only the position, and six is for full 3D.",
          },
        },
      ],
      [
        {
          teach:
            "Rotating a 2D point by angle `theta` uses sine and cosine:\n\n```python\nimport math\nx2 = x * math.cos(theta) - y * math.sin(theta)\ny2 = x * math.sin(theta) + y * math.cos(theta)\n```\n\nThis is a **rotation matrix** written out. Angles in `math.cos` and `math.sin` are in **radians**, not degrees. 180 degrees equals pi radians.",
          question: {
            type: "mcq",
            prompt: "Which is 90 degrees in radians?",
            options: ["pi / 2", "pi", "pi / 180", "2 * pi"],
            answer: "pi / 2",
            explanation: "180 degrees is pi radians, so 90 degrees is half of that. Passing 90 straight to `math.cos` would treat it as 90 radians.",
          },
        },
        {
          teach:
            "To move a point from a child frame into its parent frame, **rotate first, then translate** by the child's origin offset. A point at (1, 0) in a frame rotated 90 degrees left and placed at (5, 0) in the parent:\n\nrotate (1, 0) by 90 degrees to get (0, 1), then add (5, 0) to get (5, 1).\n\nThe order matters. Translating first and then rotating gives a different answer.",
          question: {
            type: "output",
            prompt: "Following rotate then translate, where is the point (1, 0) in the parent frame?",
            code: "# child frame rotated 90 deg left,\n# origin at (5, 0) in the parent\npoint_in_child = (1, 0)",
            options: ["(5, 1)", "(6, 0)", "(1, 5)", "(0, 6)"],
            answer: "(5, 1)",
            explanation: "Rotating (1, 0) by 90 degrees gives (0, 1). Adding the origin (5, 0) yields (5, 1). (6, 0) skips the rotation.",
          },
        },
        {
          teach:
            "In ROS 2 the **tf2** library keeps track of all the frames as a **tree**: each frame has one parent and a transform to it. Nodes publish transforms such as `odom` to `base_link`, and anyone can ask tf2 \"where is `laser` relative to `map`?\" It chains the transforms along the tree.\n\n```bash\nros2 run tf2_tools view_frames\nros2 run tf2_ros tf2_echo map base_link\n```",
          question: {
            type: "mcq",
            prompt: "What does tf2 do when you ask for the transform between two frames that are not directly linked?",
            options: ["Chains transforms along the tree between them", "Returns an error until you publish a direct link", "Guesses using the lidar", "Uses only the most recent node"],
            answer: "Chains transforms along the tree between them",
            explanation: "Frames form a tree, so any two connected frames have a path, and tf2 multiplies along that path. It errors only if no path exists.",
          },
        },
        {
          teach:
            "Several standard frame names are used across ROS 2 robots. `base_link` is attached to the robot body. `odom` is a fixed frame where position is smooth but slowly drifts. `map` is the global frame that does not drift but can jump when the robot corrects its position.\n\nA typical chain is `map` to `odom` to `base_link` to each sensor frame.",
          question: {
            type: "mcq",
            prompt: "Which frame is attached to and moves with the robot body?",
            options: ["base_link", "map", "odom", "world only"],
            answer: "base_link",
            explanation: "`base_link` is the robot's own frame. `odom` and `map` are fixed reference frames the robot moves within.",
          },
        },
      ],
      [
        {
          teach:
            "Why have both `odom` and `map`? Wheel odometry is smooth but drifts over time. Localization against a map is accurate but corrects in jumps. If you drove control from `map`, every correction would cause a sudden jerk.\n\nSo the controller follows the smooth `odom` frame, while the `map` to `odom` transform absorbs the corrections.",
          question: {
            type: "mcq",
            prompt: "Why do controllers usually follow the odom frame rather than map?",
            options: ["odom is smooth, with no sudden jumps", "odom never drifts", "map cannot be used on a robot", "odom is more accurate globally"],
            answer: "odom is smooth, with no sudden jumps",
            explanation: "Odom drifts but moves continuously, which is what control needs. It is not accurate globally, which is what map provides.",
          },
        },
        {
          teach:
            "Orientation in 3D is tricky. **Euler angles** (roll, pitch, yaw) are easy to read but suffer **gimbal lock**: at some orientations two axes line up and you lose a degree of freedom. **Quaternions** use four numbers and avoid this, which is why ROS messages store orientation as `x, y, z, w`.\n\nA quaternion of `(0, 0, 0, 1)` means \"no rotation\".",
          question: {
            type: "mcq",
            prompt: "Why do ROS messages store orientation as quaternions?",
            options: ["They avoid gimbal lock", "They are easier for humans to read", "They only need one number", "They work only in 2D"],
            answer: "They avoid gimbal lock",
            explanation: "Quaternions represent any 3D rotation without losing a degree of freedom. They are harder to read, not easier, and use four numbers.",
          },
        },
        {
          teach:
            "Timestamps matter as much as positions. A transform is valid **at a time**. A lidar scan stamped 120 ms ago must be placed using where the robot was 120 ms ago, not where it is now. tf2 stores a short history and can look up the transform at a given time.\n\nIf you ask for the latest transform for old data, a fast-moving robot places obstacles in the wrong spots.",
          question: {
            type: "mcq",
            prompt: "A scan is 120 ms old. Which transform should place its points?",
            options: ["The robot pose at the scan's timestamp", "The newest robot pose, since it is the most accurate", "Always the origin", "The map frame's last jump"],
            answer: "The robot pose at the scan's timestamp",
            explanation: "The scan was taken from where the robot was then. Using the current pose shifts obstacles by however far the robot moved since.",
          },
        },
        {
          teach:
            "The three most common frame bugs: mixing **degrees and radians**, using a **left-handed** convention on one side, and **applying a transform in the wrong direction** (child to parent versus parent to child).\n\nWhen something is mirrored or offset oddly, test with a point whose answer you know, like one meter straight ahead, and print it in every frame along the chain.",
          question: {
            type: "truefalse",
            prompt: "One part of the system using a flipped axis convention can make objects appear mirrored on the map.",
            answer: "true",
            explanation: "A flipped axis mirrors positions. Battery level, PWM, and QoS settings do not change geometry.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rob-control-fundamentals",
    levels: [
      [
        {
          teach:
            "**Control** means making a quantity reach a target and stay there: a wheel at 1 m/s, a room at 21 degrees, a drone at 2 m altitude. The target is the **setpoint**. What you actually measure is the **output**.\n\nThe controller's job is to push the output toward the setpoint by adjusting something it can command, called the **input** to the system (such as motor power).",
          question: {
            type: "mcq",
            prompt: "A wheel should spin at 1 m/s. What is the 1 m/s called?",
            options: ["Setpoint", "Output", "Input", "Noise"],
            answer: "Setpoint",
            explanation: "The setpoint is the desired value. The output is the measured actual speed.",
          },
        },
        {
          teach:
            "**Open loop** control sends a command without checking the result: \"set motor power to 50% for 2 seconds\" and hope the robot moved 1 meter. **Closed loop** (feedback) control measures the result and corrects the command.\n\nOpen loop breaks as soon as anything changes: a lower battery, a heavier load, a slope. Closed loop adapts because it sees the error.",
          question: {
            type: "mcq",
            prompt: "Which one is closed loop?",
            options: ["Reading wheel speed and adjusting power to hit a target", "Setting power to 50% and waiting", "Playing a fixed motor sequence", "Driving for exactly 2 seconds"],
            answer: "Reading wheel speed and adjusting power to hit a target",
            explanation: "Closed loop means the measurement feeds back into the command. The others never check the result.",
          },
        },
        {
          teach:
            "The core quantity of feedback is the **error**: setpoint minus measurement.\n\n```text\nerror = setpoint - measurement\n```\n\nIf the target is 1.0 m/s and the wheel does 0.8, the error is +0.2 and the controller should add power. If the wheel does 1.2, the error is -0.2 and it should reduce power.",
          question: {
            type: "output",
            prompt: "What is the error here?",
            code: "setpoint = 1.0\nmeasurement = 1.3\nerror = setpoint - measurement",
            options: ["-0.3", "0.3", "2.3", "1.3"],
            answer: "-0.3",
            explanation: "1.0 minus 1.3 is -0.3. The negative sign says the output is above the target, so the controller should reduce power.",
          },
        },
        {
          teach:
            "A simple feedback rule is **proportional** control: command = gain times error. Bigger error means a bigger correction. The **gain** (often called `Kp`) sets how aggressive it is.\n\n```c\npower = kp * error;\n```\n\nToo small a gain is slow to correct. Too large a gain overcorrects and can oscillate.",
          question: {
            type: "mcq",
            prompt: "With `power = kp * error`, what happens when the error is zero?",
            options: ["The correction is zero", "The power is at maximum", "The loop becomes open loop", "The gain doubles"],
            answer: "The correction is zero",
            explanation: "Anything times zero is zero, so a perfectly on-target output asks for no correction from this term.",
          },
        },
      ],
      [
        {
          teach:
            "The **step response** shows how a system reacts when the setpoint suddenly jumps (a \"step\"), for example from 0 to 1 m/s. Plotting the output over time reveals four things: **rise time** (how fast it gets close), **overshoot** (how far it passes the target), **settling time** (how long until it stays near the target), and **steady-state error** (what remains at the end).",
          question: {
            type: "mcq",
            prompt: "The output shoots past the setpoint before coming back. What is that called?",
            options: ["Overshoot", "Rise time", "Steady-state error", "Settling time"],
            answer: "Overshoot",
            explanation: "Overshoot is the amount the output exceeds the target. Rise time and settling time are durations rather than amounts.",
          },
        },
        {
          teach:
            "A pure proportional controller often leaves a **steady-state error**. Example: a motor needs 30% power just to hold 1 m/s against friction. With `power = kp * error`, power is only 30% if the error is not zero, so the speed settles below the target.\n\nRaising `kp` shrinks this offset but cannot remove it, and a high gain risks instability.",
          question: {
            type: "mcq",
            prompt: "Why does proportional control alone often settle slightly off target?",
            options: ["It needs a nonzero error to produce the holding power", "Sensors always lie", "The setpoint changes by itself", "Gain cannot be greater than 1"],
            answer: "It needs a nonzero error to produce the holding power",
            explanation: "Power equals gain times error, so some leftover error is required to keep power up against friction. Sensor accuracy is not the cause.",
          },
        },
        {
          teach:
            "A system is **stable** if the output settles to a value after a disturbance, and **unstable** if it grows without bound or oscillates more and more. Feedback can create instability: if the controller reacts too hard or too late, each correction overshoots by more than the last.\n\nOn a robot that means growing wobble or a motor that slams back and forth.",
          question: {
            type: "mcq",
            prompt: "A wheel speed swings 0.2, then 0.5, then 0.9 around the target, growing each cycle. What is this?",
            options: ["An unstable loop", "A well-tuned loop", "Steady-state error", "An open loop"],
            answer: "An unstable loop",
            explanation: "Oscillations that grow mean the loop is unstable. A tuned loop would settle, and steady-state error is a constant offset, not a growing swing.",
          },
        },
        {
          teach:
            "**Delay** is the usual cause of instability. If the sensor reading is old, or the motor reacts slowly, the controller corrects for a situation that has already changed. Corrections then arrive at the wrong moment and push in the wrong direction.\n\nThis is why measuring and keeping loop timing consistent matters as much as the gain you choose.",
          question: {
            type: "truefalse",
            prompt: "Delay in the feedback path can make a loop unstable even when the gain is reasonable.",
            answer: "true",
            explanation: "Corrections based on old data arrive out of step with reality, which can amplify oscillation rather than reduce it.",
          },
        },
      ],
      [
        {
          teach:
            "A loop usually has a limit you can tune against: **higher gain gives a faster response but less stability margin**. Engineers describe this with **gain margin** and **phase margin**, which are measures of how much extra gain or delay the loop can take before going unstable.\n\nA loop that just barely works on your bench may fail with a slightly different battery or load.",
          question: {
            type: "mcq",
            prompt: "Why leave stability margin instead of tuning right at the edge?",
            options: ["Real conditions change and could push an edge-tuned loop unstable", "Margins make the loop open loop", "Edge tuning is illegal in robotics", "Margins increase overshoot to 100%"],
            answer: "Real conditions change and could push an edge-tuned loop unstable",
            explanation: "Load, battery, and wear shift the system. Margin absorbs that. Margin does not turn feedback off.",
          },
        },
        {
          teach:
            "**Saturation** is a limit on the actuator: a motor cannot give more than 100% power. If the controller asks for 300%, the actuator only delivers 100%. The loop is then effectively broken for a while, since more error no longer gives more correction.\n\nA controller must expect this and not assume its command is always applied in full.",
          question: {
            type: "mcq",
            prompt: "The controller commands 300% power but the driver caps at 100%. What does the controller wrongly assume if it ignores saturation?",
            options: ["That its full 300% command was applied", "That the sensor is broken", "That the setpoint is zero", "That the gain is negative"],
            answer: "That its full 300% command was applied",
            explanation: "Saturation means the delivered action is less than the commanded one, so a naive controller's model of the system is wrong.",
          },
        },
        {
          teach:
            "Real systems have **disturbances**: a bump, a slope, a heavier payload. Feedback reduces their effect because the error shows up and gets corrected. You can also add **feedforward**: a command computed from what you already know (for example, power needed to hold this speed) added to the feedback command.\n\nFeedforward does the predictable work and feedback cleans up what is left.",
          question: {
            type: "mcq",
            prompt: "What does feedforward add to a feedback controller?",
            options: ["An up-front command based on a known model", "A second sensor", "A guarantee of zero delay", "A way to skip the setpoint"],
            answer: "An up-front command based on a known model",
            explanation: "Feedforward acts before an error appears, using what you know. It does not remove delay or the need for a setpoint.",
          },
        },
        {
          teach:
            "Always check a controller by commanding a step and **recording the response**, then reading rise, overshoot, settling, and steady-state error from the plot. Changing one parameter at a time and rerunning the same step makes the effect clear.\n\nAvoid tuning by feel while the robot drives around: too many things change at once to learn anything.",
          question: {
            type: "fill",
            prompt: "What input should you command to inspect a loop's response in a repeatable way?",
            answer: "step|a step|step input|step setpoint",
            explanation: "A step is a known, repeatable input, so changes in the plot come from your parameter changes and not from varying inputs.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rob-pid",
    levels: [
      [
        {
          teach:
            "**PID** is the most common feedback controller. It looks at the **error** (setpoint minus measurement) in three ways and adds the results: **P** looks at the error now, **I** looks at the error accumulated over the past, **D** looks at how fast the error is changing.\n\nEach part has its own gain: `Kp`, `Ki`, `Kd`. The controller output is `Kp*P + Ki*I + Kd*D`.",
          question: {
            type: "mcq",
            prompt: "Which PID term looks at how fast the error is changing?",
            options: ["D", "P", "I", "None of them"],
            answer: "D",
            explanation: "D is the derivative term, which reacts to the rate of change. P uses the current error and I uses the accumulated error.",
          },
        },
        {
          teach:
            "The **P term** is `Kp * error`. A big error gives a big push toward the target. It is simple and fast, but on its own it often leaves a small leftover error, because a nonzero error is needed to produce any output.\n\nThink of a spring: the farther you stretch it from the target, the harder it pulls back.",
          question: {
            type: "fill",
            prompt: "With only a P term, the error is 0.2 and `Kp` is 5. What is the P output?",
            answer: "1.0|1|1.00",
            explanation: "P output is Kp times error: 5 times 0.2 is 1.0. Dividing instead of multiplying gives the wrong 0.04.",
          },
        },
        {
          teach:
            "The **I term** adds up the error over time: it keeps a running sum of `error * dt`. If a small error stays for a long time, the sum keeps growing and pushes harder until the error finally goes to zero.\n\nThat is how I removes the leftover offset P cannot fix. The price is that I can overshoot, because the sum keeps pushing even after the output reaches the target.",
          question: {
            type: "mcq",
            prompt: "What problem does the I term mainly solve?",
            options: ["A small steady error that never goes away", "Noise in the sensor", "Delay in the motor", "Slow sensor update rates"],
            answer: "A small steady error that never goes away",
            explanation: "Because I keeps accumulating while any error remains, it eventually removes the offset. It does not filter noise or fix delay.",
          },
        },
        {
          teach:
            "The **D term** is `Kd * (rate of change of error)`. If the output is rushing toward the target, D pushes back before it overshoots, like braking early when you approach a stop line.\n\nD acts as damping and reduces overshoot. Its weakness is noise: a jittery sensor makes the rate of change jump wildly.",
          question: {
            type: "mcq",
            prompt: "What is the main benefit of the D term?",
            options: ["It damps motion and reduces overshoot", "It removes steady-state error", "It makes the loop open loop", "It speeds up the sensor"],
            answer: "It damps motion and reduces overshoot",
            explanation: "D reacts to how fast things are changing and brakes early. Removing steady-state error is the job of I.",
          },
        },
      ],
      [
        {
          teach:
            "In code, a PID runs once per **loop period** `dt` (the time between updates):\n\n```c\nerr = setpoint - meas;\nintegral += err * dt;\nderiv = (err - prev_err) / dt;\nout = kp*err + ki*integral + kd*deriv;\nprev_err = err;\n```\n\nThe controller needs to remember `integral` and `prev_err` between calls, so they live in a struct or class.",
          question: {
            type: "mcq",
            prompt: "Why must `integral` and `prev_err` be remembered between loop iterations?",
            options: ["I and D depend on past values", "P needs them", "The compiler requires it", "They store the setpoint"],
            answer: "I and D depend on past values",
            explanation: "The integral is a running total and the derivative compares with the previous error. P uses only the current error.",
          },
        },
        {
          teach:
            "A standard way to **tune** by hand: set `Ki` and `Kd` to zero. Raise `Kp` until the response is fast but starts to oscillate, then back off a bit. Add `Kd` to calm the overshoot. Add a small `Ki` last to remove leftover error.\n\nChange one gain at a time and compare step responses.",
          question: {
            type: "mcq",
            prompt: "In hand tuning, which gain do you usually add last?",
            options: ["Ki, in small amounts", "Kp", "Kd, in large amounts", "All three together"],
            answer: "Ki, in small amounts",
            explanation: "I adds lag and overshoot, so you add it last and gently. Changing all three at once hides which one caused what.",
          },
        },
        {
          teach:
            "**Integral windup** happens when the actuator is saturated. The error stays large, so the integral keeps growing even though more output has no effect. When the target is finally reached, the huge integral keeps pushing and causes a big overshoot.\n\nThe common fix is **anti-windup**: clamp the integral to a range, or stop integrating while the output is saturated.",
          question: {
            type: "mcq",
            prompt: "What is a simple anti-windup technique?",
            options: ["Limit the integral to a fixed range", "Increase Ki a lot", "Remove the P term", "Run the loop slower"],
            answer: "Limit the integral to a fixed range",
            explanation: "Clamping stops the sum from growing without bound while the actuator cannot respond. A bigger Ki would make windup worse.",
          },
        },
        {
          teach:
            "A robot's motor speed loop might run at 100 Hz, so `dt` is 0.01 s. Use the **real measured** `dt` if the loop timing varies, because I and D both scale with it.\n\n```c\nfloat dt = now - last_time;\nif (dt <= 0.0f) return last_out;\n```\n\nDividing by a zero or tiny `dt` in the D term produces a huge spike, so guard against it.",
          question: {
            type: "truefalse",
            prompt: "Dividing by a very small dt in the D term can produce a huge output spike.",
            answer: "true",
            explanation: "The derivative is error change divided by dt, so a tiny dt makes it enormous. A guard on dt prevents this.",
          },
        },
      ],
      [
        {
          teach:
            "**Derivative kick**: when the setpoint changes suddenly, the error jumps in one step and the D term spikes. A common fix is to take the derivative of the **measurement** instead of the error, so setpoint steps do not cause a spike.\n\n```c\nderiv = -(meas - prev_meas) / dt;\n```\n\nThe minus sign keeps the direction right, since error is setpoint minus measurement.",
          question: {
            type: "mcq",
            prompt: "Why differentiate the measurement instead of the error?",
            options: ["Setpoint jumps no longer cause a D spike", "It removes all noise", "It makes I unnecessary", "It speeds up the loop"],
            answer: "Setpoint jumps no longer cause a D spike",
            explanation: "A sudden setpoint change makes the error jump, but the measurement itself changes smoothly. Noise is still present in the measurement.",
          },
        },
        {
          teach:
            "Sensor noise is amplified by D. A common fix is to **low-pass filter** the derivative, which smooths fast jitter. A simple filter blends the new value with the old one:\n\n```c\nd_filt = a * d_filt + (1 - a) * deriv;\n```\n\nA larger `a` smooths more but adds lag. Too much filtering weakens the damping you wanted from D.",
          question: {
            type: "mcq",
            prompt: "What is the trade-off of filtering the D term more heavily?",
            options: ["Less noise but more lag", "More noise but less lag", "No change in either", "It disables the I term"],
            answer: "Less noise but more lag",
            explanation: "Smoothing averages over past values, so the signal reacts later. That delay can reduce the damping benefit of D.",
          },
        },
        {
          teach:
            "A PID has a **fixed structure**, so it works best when the system behaves roughly the same all the time. If the payload or friction changes a lot, one set of gains can be too gentle in one case and unstable in another.\n\nOptions include **gain scheduling** (different gains for different conditions), adding feedforward, or using more advanced control.",
          question: {
            type: "mcq",
            prompt: "A robot arm's load changes a lot and one set of gains behaves poorly. Which option fits?",
            options: ["Gain scheduling or feedforward", "Removing the sensor", "Setting all gains to zero", "Making dt larger"],
            answer: "Gain scheduling or feedforward",
            explanation: "Switching gains by condition or adding a model-based term handles varying dynamics. Removing the sensor breaks feedback entirely.",
          },
        },
        {
          teach:
            "Debug a bad PID in a fixed order. Check the **sign**: if the output pushes the wrong way, the loop runs away immediately. Check **units and scaling** of the measurement and output. Check **saturation and windup**. Check that `dt` is consistent. Only then retune gains.\n\nMost \"tuning problems\" are really sign, scaling, or timing bugs.",
          question: {
            type: "truefalse",
            prompt: "A reversed sign in the error or output can turn feedback into a runaway, so check it before retuning gains.",
            answer: "true",
            explanation: "A reversed sign turns negative feedback into positive feedback, which runs away right away. Gain values only matter once the sign is right.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rob-state-estimation",
    levels: [
      [
        {
          teach:
            "A robot never knows its true position. It only has **measurements**, which are imperfect, and it has to guess the **state**: the numbers that describe the robot right now, such as position, heading, and speed.\n\n**State estimation** is the job of turning noisy measurements into the best possible guess of the state.",
          question: {
            type: "mcq",
            prompt: "What is the state of a robot?",
            options: ["The numbers describing its condition, like position and speed", "Its battery brand", "The program's source code", "Its list of sensors"],
            answer: "The numbers describing its condition, like position and speed",
            explanation: "State means the quantities you want to know, like position and heading. Sensors give measurements related to it.",
          },
        },
        {
          teach:
            "Real sensors are **noisy**: measure the same thing twice and you get slightly different numbers. A distance sensor facing a wall 1.00 m away may read 0.98, 1.03, 1.01.\n\nNoise is random jitter around the true value. **Averaging** several readings reduces it, because random errors tend to cancel out.",
          question: {
            type: "mcq",
            prompt: "Why does averaging several readings of a still object help?",
            options: ["Random errors tend to cancel out", "It makes the sensor faster", "It removes any constant offset", "It changes the true value"],
            answer: "Random errors tend to cancel out",
            explanation: "Noise goes both above and below the truth, so the average is closer. A constant offset (bias) is not removed by averaging.",
          },
        },
        {
          teach:
            "**Uncertainty** is how sure you are of an estimate. Saying \"the robot is at x = 2.0 m\" is incomplete. \"At 2.0 m, give or take 0.1 m\" is useful, because a planner can decide how close to a wall it is safe to go.\n\nA common way to describe it is a **variance** or **standard deviation**: a bigger number means less certainty.",
          question: {
            type: "mcq",
            prompt: "Estimate A has a standard deviation of 0.05 m. Estimate B has 0.5 m. Which do you trust more?",
            options: ["A, because its uncertainty is smaller", "B, because its number is bigger", "Both equally", "Neither can be compared"],
            answer: "A, because its uncertainty is smaller",
            explanation: "A smaller standard deviation means the estimate is tighter around its value. Bigger is worse here, not better.",
          },
        },
        {
          teach:
            "**Dead reckoning** estimates position by starting from a known point and adding up motion: \"I was at the door, drove 2 m at 90 degrees, so I am here\". Wheel encoders and gyros are the usual inputs.\n\nIt works with no outside reference, but every small error is added in too, so **the error grows over time**.",
          question: {
            type: "truefalse",
            prompt: "In dead reckoning, position error tends to grow the longer the robot drives.",
            answer: "true",
            explanation: "Each step adds a little error and nothing corrects it, so errors accumulate. That is why robots add outside references.",
          },
        },
      ],
      [
        {
          teach:
            "**Wheel odometry** for a two-wheel robot: from each wheel's travelled distance, the robot's forward step is the average and its turn is the difference divided by the distance between the wheels.\n\n```python\nd = (d_left + d_right) / 2\ndtheta = (d_right - d_left) / wheel_base\nx += d * math.cos(theta)\ny += d * math.sin(theta)\ntheta += dtheta\n```",
          question: {
            type: "output",
            prompt: "The left wheel moves 1.0 m and the right wheel also moves 1.0 m. What is `dtheta`?",
            code: "d_left = 1.0\nd_right = 1.0\nwheel_base = 0.5\ndtheta = (d_right - d_left) / wheel_base",
            options: ["0.0", "2.0", "0.5", "-2.0"],
            answer: "0.0",
            explanation: "Both wheels travelled the same distance, so the difference is zero and the robot drove straight with no turn.",
          },
        },
        {
          teach:
            "Odometry errors have causes: **wheel slip** on smooth floors, wheel diameter that is slightly wrong, and encoder resolution. A tiny error in the **heading** is the worst, since every later step points slightly the wrong way.\n\nA 1 degree heading error after driving 10 m puts you about 17 cm sideways from where you think you are.",
          question: {
            type: "mcq",
            prompt: "Why is a small heading error especially harmful in dead reckoning?",
            options: ["Every later distance is applied in a slightly wrong direction", "It makes the wheels spin faster", "It breaks the encoders", "It only affects height"],
            answer: "Every later distance is applied in a slightly wrong direction",
            explanation: "The position error grows with distance traveled in the wrong direction, so a small angle becomes a large offset.",
          },
        },
        {
          teach:
            "Gyro heading is found by **integrating** the rotation rate: `theta += gyro * dt`. It is smooth and responsive but suffers drift from bias. Wheel odometry heading suffers slip. Neither is trustworthy alone for long.\n\nThis is the core reason for combining sensors: each one's weakness is covered by another's strength.",
          question: {
            type: "mcq",
            prompt: "Gyro heading is computed by:",
            options: ["Adding rotation rate times dt each step", "Reading an angle directly from the sensor", "Averaging the lidar scan", "Dividing encoder ticks by dt"],
            answer: "Adding rotation rate times dt each step",
            explanation: "A gyro measures rate, so angle comes from summing rate times dt. Any bias in the rate is summed too, which causes drift.",
          },
        },
        {
          teach:
            "To correct dead reckoning you need an **absolute** measurement that does not drift: a GPS fix, a known landmark, a wall seen by lidar, a compass. Each one is imperfect too, but its error does not grow with time.\n\nEstimators blend the drifting but smooth source with the noisy but non-drifting source.",
          question: {
            type: "mcq",
            prompt: "Which source can correct accumulated dead-reckoning drift?",
            options: ["A measurement against a fixed landmark", "More wheel encoder ticks", "A faster loop rate", "A bigger battery"],
            answer: "A measurement against a fixed landmark",
            explanation: "A landmark gives an absolute position that does not accumulate error. Counting more ticks just keeps adding to drift.",
          },
        },
      ],
      [
        {
          teach:
            "Noise comes in different kinds. **White noise** is random and independent each reading. **Bias** is a constant offset. **Drift** is an offset that moves slowly. **Outliers** are occasional wild readings, such as a lidar hit on a passing person or a reflection.\n\nEach kind needs a different treatment: averaging for white noise, calibration for bias, correction for drift, rejection for outliers.",
          question: {
            type: "mcq",
            prompt: "A sensor sometimes returns a single wildly wrong reading. Which treatment fits best?",
            options: ["Reject outliers, for example with a median or a gate", "Subtract a constant", "Do nothing, averaging fixes it", "Double the loop rate"],
            answer: "Reject outliers, for example with a median or a gate",
            explanation: "One huge value drags an average a lot. A median or a validity check ignores it instead.",
          },
        },
        {
          teach:
            "A **median filter** takes the middle value of the last few readings. Given readings 1.0, 1.1, 9.9, 1.0, 1.1, the middle sorted value is 1.1, while the average is 2.82. The median ignores the one bad reading.\n\nIt rejects spikes well, though it adds a small delay and does not smooth ordinary jitter as strongly.",
          question: {
            type: "output",
            prompt: "What does a median of these five readings give?",
            code: "readings = [1.0, 1.1, 9.9, 1.0, 1.1]\nmedian = sorted(readings)[len(readings) // 2]",
            options: ["1.1", "9.9", "2.82", "1.0"],
            answer: "1.1",
            explanation: "Sorted: 1.0, 1.0, 1.1, 1.1, 9.9. Index 2 is 1.1. The spike 9.9 does not affect it, unlike the average of 2.82.",
          },
        },
        {
          teach:
            "A simple **exponential moving average** filter blends each new reading into a running value:\n\n```python\nest = alpha * z + (1 - alpha) * est\n```\n\n`alpha` between 0 and 1 sets how much you trust the new reading `z`. Small alpha is smooth but slow. Large alpha is quick but noisy. It is the simplest estimator and the idea behind the more powerful ones.",
          question: {
            type: "mcq",
            prompt: "You want a very smooth but slower-reacting estimate. Which alpha?",
            options: ["A small one, like 0.05", "A large one, like 0.95", "Exactly 1.0", "A negative one"],
            answer: "A small one, like 0.05",
            explanation: "A small alpha trusts the old estimate more, so noise is smoothed but changes show up slowly. Alpha 1.0 would just copy the raw reading.",
          },
        },
        {
          teach:
            "Do not forget the **model** behind the numbers. A good estimator uses knowledge: a robot with a commanded speed of 1 m/s will not suddenly be 5 m away in 0.1 s. Checking new data against what is physically plausible, called **gating**, rejects impossible readings.\n\nEstimation is combining two imperfect things: what you predict from motion, and what you measure.",
          question: {
            type: "mcq",
            prompt: "A robot moving at 1 m/s gets a position reading 5 m away from the last one after 0.1 s. What should a gate do?",
            options: ["Reject it as physically implausible", "Accept it fully", "Double the speed estimate", "Restart the robot"],
            answer: "Reject it as physically implausible",
            explanation: "At 1 m/s the robot can move about 0.1 m in 0.1 s. A 5 m jump is far outside that, so it is most likely a bad reading.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rob-kalman",
    levels: [
      [
        {
          teach:
            "The **Kalman filter** is a recipe for estimating a hidden state from noisy measurements. It does two things on repeat: **predict** where the state should be now, using a motion model, and **update** that guess using a fresh measurement.\n\nIt also tracks how uncertain it is, and weighs prediction against measurement accordingly.",
          question: {
            type: "mcq",
            prompt: "What are the two repeating steps of a Kalman filter?",
            options: ["Predict and update", "Sense and ignore", "Train and test", "Read and write"],
            answer: "Predict and update",
            explanation: "Predict moves the estimate forward with the model, and update corrects it with a measurement.",
          },
        },
        {
          teach:
            "Take a 1D example: a robot on a line. **Predict**: if it was at 2.0 m and moved at 1 m/s for 1 s, you predict 3.0 m. But the motion is imperfect, so uncertainty **grows** in this step.\n\n**Update**: a sensor says 3.2 m. The measurement is also noisy. The filter picks a value between 3.0 and 3.2, and the uncertainty **shrinks**.",
          question: {
            type: "mcq",
            prompt: "What happens to uncertainty in the predict step?",
            options: ["It grows", "It shrinks", "It becomes zero", "It stays the same always"],
            answer: "It grows",
            explanation: "Moving without a new measurement adds model error, so you know less. Measurements are what shrink uncertainty in the update.",
          },
        },
        {
          teach:
            "How much to trust the measurement versus the prediction is set by the **Kalman gain**, a number between 0 and 1 in the 1D case. If the measurement is very noisy, the gain is near 0 and the filter mostly keeps its prediction. If the prediction is very uncertain, the gain is near 1 and it follows the measurement.\n\n`new = predicted + gain * (measured - predicted)`",
          question: {
            type: "output",
            prompt: "What is the new estimate?",
            code: "predicted = 3.0\nmeasured = 3.2\ngain = 0.5\nnew = predicted + gain * (measured - predicted)",
            options: ["3.1", "3.2", "3.0", "3.5"],
            answer: "3.1",
            explanation: "The difference is 0.2, half of it is 0.1, so 3.0 plus 0.1 is 3.1. A gain of 1 would give 3.2.",
          },
        },
        {
          teach:
            "Why is it so popular? It is **cheap** (a few multiplications per step), it works **online** (one measurement at a time, no history to store), and it gives an uncertainty along with every estimate.\n\nIt is optimal under a specific set of assumptions: a linear model and Gaussian (bell-curve) noise. Real systems only approximately meet them, but it works well in practice.",
          question: {
            type: "mcq",
            prompt: "Which is an advantage of the Kalman filter?",
            options: ["It gives an estimate and its uncertainty with little computation", "It needs no model at all", "It stores every past measurement", "It works only offline"],
            answer: "It gives an estimate and its uncertainty with little computation",
            explanation: "It updates one step at a time using only the current estimate. It does require a model and does not need the full history.",
          },
        },
      ],
      [
        {
          teach:
            "The filter keeps a **state vector** `x` (for example position and velocity) and a **covariance matrix** `P` describing the uncertainty in each state and how errors in them relate. The diagonal of `P` holds the variances.\n\nFor a 1D robot with state `[position, velocity]`, `x` has 2 numbers and `P` is a 2 by 2 matrix.",
          question: {
            type: "fill",
            prompt: "A state is `[x, y, vx, vy]`. What size is the covariance matrix `P`?",
            answer: "4 by 4|4x4|4 x 4",
            explanation: "P is square with one row and column per state value. Four states give a 4 by 4 matrix.",
          },
        },
        {
          teach:
            "Predict uses a **state transition** model: `x = F x`, and then grows uncertainty by **process noise** `Q`: `P = F P F^T + Q`. For constant velocity, `F` advances position by velocity times `dt`.\n\nA bigger `Q` says \"my motion model is less reliable\", so the filter trusts new measurements more.",
          question: {
            type: "mcq",
            prompt: "You raise the process noise Q. How does the filter behave?",
            options: ["It trusts measurements more and the model less", "It trusts the model more", "It ignores measurements", "It stops predicting"],
            answer: "It trusts measurements more and the model less",
            explanation: "A larger Q means more uncertainty added in predict, so the gain rises and measurements pull harder.",
          },
        },
        {
          teach:
            "Update uses a **measurement model** `H` (how state maps to what the sensor sees) and **measurement noise** `R`. The steps: compute the **innovation** `y = z - H x` (measurement minus predicted measurement), compute the gain `K`, then `x = x + K y` and shrink `P`.\n\nA bigger `R` says \"this sensor is noisy\", so the gain falls.",
          question: {
            type: "mcq",
            prompt: "What is the innovation in a Kalman update?",
            options: ["Measurement minus predicted measurement", "The process noise", "The state transition matrix", "The loop rate"],
            answer: "Measurement minus predicted measurement",
            explanation: "It is how surprised the filter is by the new measurement. Large innovations pull the estimate more.",
          },
        },
        {
          teach:
            "Here is one full cycle of a 1D constant-velocity filter in Python with NumPy. Read it top to bottom: the first lines predict, the rest update.\n\n```python\nF = np.array([[1, dt], [0, 1]])\nH = np.array([[1, 0]])   # we measure position only\nx = F @ x\nP = F @ P @ F.T + Q\ny = z - H @ x\nS = H @ P @ H.T + R\nK = P @ H.T @ np.linalg.inv(S)\nx = x + K @ y\nP = (np.eye(2) - K @ H) @ P\n```",
          question: {
            type: "mcq",
            prompt: "In the code above, what does `H = [[1, 0]]` mean?",
            options: ["The sensor measures position, not velocity", "The sensor measures velocity only", "The robot never moves", "Both states are measured"],
            answer: "The sensor measures position, not velocity",
            explanation: "H picks the first state, which is position, out of `[position, velocity]`. Velocity is estimated indirectly.",
          },
        },
      ],
      [
        {
          teach:
            "Tuning means choosing **Q** and **R**. R can often be measured: record a still sensor and take the variance of its readings. Q is harder, since it describes unmodeled behavior, so it is usually tuned by trial against logs.\n\nIf the estimate lags behind real motion, Q is probably too small. If it is jittery, Q is too big or R too small.",
          question: {
            type: "mcq",
            prompt: "The estimate follows the robot's real motion with a visible lag. Which change is most likely to help?",
            options: ["Increase Q", "Decrease Q", "Increase R a lot", "Remove the update step"],
            answer: "Increase Q",
            explanation: "A larger Q makes the filter trust the model less and follow measurements sooner. A larger R would make the lag worse.",
          },
        },
        {
          teach:
            "A good sanity check is **consistency**: over time, innovations should look like random noise centered on zero, with spread matching what the filter predicts. If innovations are consistently positive, there is a bias, or the model is wrong.\n\nAlso watch `P`: it should settle at a reasonable size. If it shrinks to nearly zero, the filter becomes overconfident and ignores new data.",
          question: {
            type: "mcq",
            prompt: "The covariance P shrinks to almost zero while the real error is large. What is the risk?",
            options: ["The filter becomes overconfident and ignores measurements", "The filter becomes faster", "The sensor is broken for sure", "Nothing, it means perfect tracking"],
            answer: "The filter becomes overconfident and ignores measurements",
            explanation: "A tiny P means the gain is tiny, so corrections barely move the estimate even when it is wrong.",
          },
        },
        {
          teach:
            "Numerical care matters. Subtracting large nearly-equal numbers in the covariance update can make `P` lose symmetry or even go **negative**, which is impossible for a real variance. Common fixes are the symmetric form of the update (the Joseph form) or forcing `P` to stay symmetric.\n\nA covariance with a negative diagonal means the filter has numerically broken.",
          question: {
            type: "truefalse",
            prompt: "A negative variance on the diagonal of P is a sign of a numerical or modeling bug.",
            answer: "true",
            explanation: "Variance cannot be negative, so a negative diagonal means rounding or a wrong model has corrupted the covariance.",
          },
        },
        {
          teach:
            "Measurements do not always arrive on time or in order. Run **predict** up to the measurement's timestamp using the real `dt`, then **update**. Skipped predict steps leave the filter behind the real state.\n\nIf a sensor drops out, keep predicting. Uncertainty grows honestly, and the filter recovers when data returns.",
          question: {
            type: "mcq",
            prompt: "A sensor drops out for two seconds. What should the filter do?",
            options: ["Keep predicting, letting uncertainty grow", "Reset the state to zero", "Freeze the estimate and uncertainty", "Stop running permanently"],
            answer: "Keep predicting, letting uncertainty grow",
            explanation: "Predicting without updates honestly reflects the growing doubt. Freezing would claim the estimate is still as certain as before.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rob-sensor-fusion",
    levels: [
      [
        {
          teach:
            "**Sensor fusion** means combining several sensors to get an estimate better than any one of them gives alone. The idea works because sensors fail in different ways: one is smooth but drifts, another is noisy but never drifts.\n\nCombining them cancels each other's weakness, like using a map and your sense of footsteps together to know where you are.",
          question: {
            type: "mcq",
            prompt: "Why does fusing sensors with different weaknesses work?",
            options: ["One sensor's strength covers another's weakness", "Every sensor is perfect when paired", "It removes the need for any model", "It makes sensors read faster"],
            answer: "One sensor's strength covers another's weakness",
            explanation: "Fusion only helps when the errors are different. Pairing does not make a sensor perfect or faster.",
          },
        },
        {
          teach:
            "A classic pair is a **gyroscope** and an **accelerometer** for tilt. The gyro is smooth and quick but its angle **drifts** slowly because small errors add up. The accelerometer senses gravity, so it gives a tilt angle that does not drift, but it is **noisy** and gets confused when the robot accelerates.\n\nOne is good short term, the other is good long term.",
          question: {
            type: "mcq",
            prompt: "Which sensor gives a tilt angle that does not drift over time?",
            options: ["The accelerometer, using gravity", "The gyroscope's integrated angle", "The wheel encoder", "The motor driver"],
            answer: "The accelerometer, using gravity",
            explanation: "Gravity always points down, so the accelerometer has a fixed reference. The integrated gyro angle drifts.",
          },
        },
        {
          teach:
            "A **complementary filter** mixes the two with a simple rule: trust the gyro for fast changes and the accelerometer for the slow average.\n\n```python\nangle = 0.98 * (angle + gyro * dt) + 0.02 * accel_angle\n```\n\nEach step moves forward with the gyro, then gets nudged slightly toward the accelerometer, which pulls out the drift.",
          question: {
            type: "output",
            prompt: "With these values, what is the new `angle`?",
            code: "angle = 10.0\ngyro = 0.0\ndt = 0.01\naccel_angle = 20.0\nangle = 0.98 * (angle + gyro * dt) + 0.02 * accel_angle",
            options: ["10.2", "20.0", "9.8", "10.0"],
            answer: "10.2",
            explanation: "0.98 times 10.0 is 9.8, plus 0.02 times 20.0 which is 0.4, giving 10.2. The nudge toward 20 is small by design.",
          },
        },
        {
          teach:
            "The weights (0.98 and 0.02) must add up to 1. A bigger gyro weight means smoother output but slower drift correction. A bigger accelerometer weight corrects drift faster but passes more noise through.\n\nThis is the first fusion tool to learn: cheap, easy to code, and good enough for many small robots.",
          question: {
            type: "mcq",
            prompt: "You raise the accelerometer weight in a complementary filter. What is the effect?",
            options: ["Drift is corrected faster but more noise gets through", "The output becomes perfectly smooth", "The gyro is ignored for good", "Nothing changes"],
            answer: "Drift is corrected faster but more noise gets through",
            explanation: "The accelerometer is noisy, so trusting it more brings its noise along with its drift-free reference.",
          },
        },
      ],
      [
        {
          teach:
            "A complementary filter can also be seen as a **crossover**: a **low-pass** filter on the accelerometer (keep slow parts) plus a **high-pass** filter on the gyro (keep fast parts). Together they cover all frequencies.\n\nA time constant sets where the crossover lies, for example 0.5 s. Changes faster than that follow the gyro, slower ones follow the accelerometer.",
          question: {
            type: "mcq",
            prompt: "In a complementary filter, which sensor provides the slow, long-term part?",
            options: ["The accelerometer", "The gyroscope", "Neither", "Both equally at all speeds"],
            answer: "The accelerometer",
            explanation: "The gyro covers fast changes. The accelerometer corrects the slow trend, so its low frequencies are kept.",
          },
        },
        {
          teach:
            "The **EKF** (extended Kalman filter) is the Kalman filter for **nonlinear** systems. A robot's motion uses sine and cosine of heading, which is not a straight-line relation. The EKF handles this by **linearizing**: at each step it approximates the curve with a straight line around the current estimate, using derivatives called the **Jacobian**.",
          question: {
            type: "mcq",
            prompt: "Why is an EKF used instead of a plain Kalman filter for a robot with heading?",
            options: ["Motion with sine and cosine is nonlinear", "A plain Kalman filter cannot use sensors", "EKF needs no covariance", "Heading is always linear"],
            answer: "Motion with sine and cosine is nonlinear",
            explanation: "The plain filter assumes linear models. The EKF linearizes the nonlinear model around the current estimate.",
          },
        },
        {
          teach:
            "A common robot setup fuses **wheel odometry** with an **IMU**. Odometry gives forward speed but drifts in heading when wheels slip. The gyro gives a good turn rate. An EKF takes both, weighting each by its noise (the `R` and `Q` values), and outputs a better pose.\n\nIn ROS 2 a package called `robot_localization` provides an EKF node for exactly this.",
          question: {
            type: "mcq",
            prompt: "In the odometry plus IMU setup, which input is better at heading changes during wheel slip?",
            options: ["The gyroscope in the IMU", "The wheel odometry", "Neither can measure turning", "The battery sensor"],
            answer: "The gyroscope in the IMU",
            explanation: "A gyro measures rotation directly and does not care about wheel slip. Odometry heading suffers when wheels slip.",
          },
        },
        {
          teach:
            "Each sensor's **covariance** tells the filter how much to trust it. If you report the same low noise for a poor sensor, the filter will trust it too much. A message such as an IMU reading carries covariance fields, and the fusion node reads them.\n\nSetting honest values is part of the job. Values taken from datasheets or from logging a still sensor are a good start.",
          question: {
            type: "truefalse",
            prompt: "Reporting a smaller noise covariance than a sensor really has makes the filter trust that sensor too much.",
            answer: "true",
            explanation: "The filter weights by the stated noise. Understating it makes the sensor seem more reliable than it is.",
          },
        },
      ],
      [
        {
          teach:
            "**Time sync** is a hidden problem. Sensors run at different rates (IMU at 200 Hz, odometry at 50 Hz, GPS at 5 Hz) and each has its own delay. Fusing a measurement with the wrong timestamp pulls the estimate in the wrong direction when the robot is moving.\n\nFilters handle this by predicting forward to each measurement's time before the update.",
          question: {
            type: "mcq",
            prompt: "A measurement arrives 80 ms late and is applied as if it were current. What is the risk?",
            options: ["The estimate is corrected using stale information", "The sensor stops working", "The covariance becomes zero", "Nothing, delay never matters"],
            answer: "The estimate is corrected using stale information",
            explanation: "The robot moved during those 80 ms, so the old measurement no longer matches the present. Using the true timestamp avoids that.",
          },
        },
        {
          teach:
            "**Outliers** can wreck a filter. One bad GPS jump of 50 m gets treated as truth if you accept it, and the estimate leaps. A **gate** compares the innovation (measurement minus prediction) with its expected spread and rejects measurements that are too far off.\n\nThe usual measure is the **Mahalanobis distance**, which scales the surprise by the uncertainty.",
          question: {
            type: "mcq",
            prompt: "What does a measurement gate do?",
            options: ["Rejects measurements that are implausibly far from the prediction", "Speeds up the filter", "Averages all sensors equally", "Increases the process noise"],
            answer: "Rejects measurements that are implausibly far from the prediction",
            explanation: "It uses the filter's own uncertainty to decide what counts as too surprising, protecting the estimate from outliers.",
          },
        },
        {
          teach:
            "Sensor errors that are **correlated** break a basic assumption. If two sensors share a cause, such as both being fed by the same underlying filtered data, they are not independent. Treating them as independent makes the filter overconfident, because it counts the same information twice.\n\nFuse raw or truly independent measurements, and avoid feeding a filter's output into another filter as if it were a new sensor.",
          question: {
            type: "mcq",
            prompt: "Two inputs actually carry the same information but are fused as independent. What results?",
            options: ["The filter becomes overconfident", "The filter becomes more accurate", "The estimate stops updating", "The loop rate doubles"],
            answer: "The filter becomes overconfident",
            explanation: "Counting one piece of evidence twice makes the filter believe it knows more than it does.",
          },
        },
        {
          teach:
            "Validate fusion with logs. Replay recorded data, compare the estimate to a **ground truth** such as a motion capture system or a surveyed path, and plot the error. A fused estimate that looks smooth is not proof that it is correct.\n\nAlso test failures on purpose: unplug the IMU or hold the wheels still, and check that the filter degrades gracefully instead of jumping.",
          question: {
            type: "fill",
            prompt: "What reference do you compare a fused estimate against to judge its accuracy?",
            answer: "ground truth|truth|a ground truth",
            explanation: "Only an independent reference reveals real error. Smoothness alone can hide a consistent offset.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rob-simulation",
    levels: [
      [
        {
          teach:
            "A **simulator** is software that imitates a robot and its world: gravity, wheels, walls, sensors. You run your real robot code against it without any hardware.\n\nWhy? A bug in simulation costs nothing, while a bug on a real robot can break it. Simulation is also faster to restart and can run at all hours.",
          question: {
            type: "mcq",
            prompt: "What is the main advantage of testing in simulation first?",
            options: ["Bugs are cheap and safe to find", "It is always exactly like reality", "It needs no code", "It replaces all hardware testing"],
            answer: "Bugs are cheap and safe to find",
            explanation: "A crash in simulation breaks nothing. Simulation is not identical to reality, so hardware testing is still needed.",
          },
        },
        {
          teach:
            "**Gazebo** is a widely used robot simulator that works with ROS 2. It has a physics engine (for forces, collisions, friction) and can render the world and simulate sensors.\n\nYour robot code does not know it is talking to a simulation. It publishes velocity commands and subscribes to sensor topics exactly as on a real robot, which is the whole point.",
          question: {
            type: "truefalse",
            prompt: "Good robot code can run against a simulator with the same topics it uses on the real robot.",
            answer: "true",
            explanation: "The simulator provides the same kind of topics, so the code needs few or no changes between simulation and hardware.",
          },
        },
        {
          teach:
            "A simulator needs a **description** of the robot: its parts, shapes, sizes, and how they connect. In ROS this is commonly a **URDF** (Unified Robot Description Format) file, written in XML.\n\nIt lists **links** (rigid parts like a chassis or a wheel) and **joints** (the connections that say how links move relative to each other).",
          question: {
            type: "mcq",
            prompt: "In a URDF, what is a link?",
            options: ["A rigid part of the robot, like a wheel", "A network cable", "A topic name", "A motor command"],
            answer: "A rigid part of the robot, like a wheel",
            explanation: "Links are the bodies. Joints connect them and describe their allowed motion.",
          },
        },
        {
          teach:
            "A simulated robot also needs **sensors**. Simulators provide virtual lidars, cameras, and IMUs that produce the same message types as real ones. They can even add noise on purpose, so your code is tested against realistic imperfect data.\n\nWithout the noise, simulated sensors are unrealistically perfect and your code may fail on the real robot.",
          question: {
            type: "mcq",
            prompt: "Why add noise to simulated sensors?",
            options: ["Real sensors are imperfect and code must cope", "It makes the simulator faster", "It removes the need for a URDF", "It makes controllers stable"],
            answer: "Real sensors are imperfect and code must cope",
            explanation: "Perfect data hides bugs that show up with real noise. The noise helps reveal them early.",
          },
        },
      ],
      [
        {
          teach:
            "Here is a tiny URDF with two links and one joint. The joint says the `wheel` link is attached to `base_link` at an offset, and can spin around the y axis:\n\n```xml\n<robot name=\"bot\">\n  <link name=\"base_link\"/>\n  <link name=\"wheel\"/>\n  <joint name=\"wheel_joint\" type=\"continuous\">\n    <parent link=\"base_link\"/>\n    <child link=\"wheel\"/>\n    <origin xyz=\"0 0.15 0\"/>\n    <axis xyz=\"0 1 0\"/>\n  </joint>\n</robot>\n```\n\nA `continuous` joint can spin without limit, like a wheel.",
          question: {
            type: "mcq",
            prompt: "Which joint type in the example above lets the wheel spin without limits?",
            options: ["continuous", "fixed", "origin", "parent"],
            answer: "continuous",
            explanation: "The `type` attribute chooses the joint behavior. `continuous` spins freely, while `fixed` would not move at all.",
          },
        },
        {
          teach:
            "Links used in simulation need physical properties. A **visual** element is what you see. A **collision** element is the shape physics uses for contacts and can be simpler. An **inertial** element gives mass and inertia.\n\nForgetting the inertial values is a classic mistake: a link with no mass can make the simulator behave oddly or refuse to load it.",
          question: {
            type: "fill",
            prompt: "Which URDF element (one word) gives a link its mass for the physics engine?",
            answer: "inertial|the inertial element",
            explanation: "Inertial holds mass and inertia. Visual is only for rendering and does not affect physics.",
          },
        },
        {
          teach:
            "Simulated sensors and motors connect to ROS 2 through a **bridge** or plugin. It translates between the simulator's internal messages and ROS 2 topics, for example turning a simulated lidar into a `/scan` topic and `/cmd_vel` into wheel motion.\n\n```bash\nros2 launch my_robot sim.launch.py\nros2 topic list\n```\n\nIf the topic list is missing `/scan`, the bridge is the first place to look.",
          question: {
            type: "mcq",
            prompt: "The simulator shows a lidar, but `/scan` does not appear in `ros2 topic list`. Where do you look first?",
            options: ["The bridge between the simulator and ROS 2", "The wheel diameter", "The PID gains", "The battery model"],
            answer: "The bridge between the simulator and ROS 2",
            explanation: "The data exists in the simulator but is not reaching ROS 2, which points at the bridge or its configuration.",
          },
        },
        {
          teach:
            "Simulation can run faster or slower than real time. The **real-time factor** compares simulated time to wall-clock time: 1.0 is real time, 0.5 is half speed. ROS nodes can follow the simulator's clock with `use_sim_time`, so timestamps match simulated time rather than your computer's clock.\n\n```bash\nros2 param set /my_node use_sim_time true\n```",
          question: {
            type: "mcq",
            prompt: "The simulation runs at a real-time factor of 0.5. What does that mean?",
            options: ["One simulated second takes two real seconds", "Simulated time runs twice as fast", "The robot moves at half its speed limit", "Sensors send half their data"],
            answer: "One simulated second takes two real seconds",
            explanation: "A factor of 0.5 means the simulation is at half speed relative to real time, so each simulated second takes two real seconds.",
          },
        },
      ],
      [
        {
          teach:
            "The **reality gap** is the difference between simulation and the real world. Simulated friction, motor response, sensor noise, and contact are approximations. A controller that is perfectly tuned in simulation can wobble or fail on hardware.\n\nTreat simulation as a filter for obvious bugs and a place to test logic, not as proof the robot will work.",
          question: {
            type: "mcq",
            prompt: "A controller works perfectly in simulation but oscillates on the robot. What is the likely reason?",
            options: ["The simulation did not model real dynamics accurately", "Simulation always lies about code bugs", "Real robots ignore controllers", "The URDF has too few links"],
            answer: "The simulation did not model real dynamics accurately",
            explanation: "Real motors, friction, and delays differ from the model. That gap is why hardware testing and tuning remain necessary.",
          },
        },
        {
          teach:
            "**Determinism** matters for testing. If a simulation gives different results every run, a failing test is hard to reproduce. Fix random seeds, use fixed step sizes, and use simulated time instead of wall-clock time.\n\nThen a failure on a continuous integration machine can be replayed on your laptop and debugged.",
          question: {
            type: "mcq",
            prompt: "Why use fixed seeds and simulated time in automated robot tests?",
            options: ["So failures are reproducible", "So tests run on real hardware", "So sensors become perfect", "So the URDF loads faster"],
            answer: "So failures are reproducible",
            explanation: "A failure you cannot repeat is nearly impossible to debug. Fixed seeds and time give the same run each time.",
          },
        },
        {
          teach:
            "Physics step size is a trade-off. A smaller step is more accurate and stable but costs more computing. A larger step is faster but can make contacts jitter or make joints explode. Gazebo lets you set the step size in the world file.\n\nIf a robot vibrates or flies apart at spawn, suspect bad inertia values or a step size that is too large before blaming your controller.",
          question: {
            type: "mcq",
            prompt: "A simulated robot jitters violently the moment it spawns. Which is a sensible first check?",
            options: ["Inertia values and physics step size", "The ROS domain ID", "The Wi-Fi password", "The message QoS"],
            answer: "Inertia values and physics step size",
            explanation: "Bad mass properties or an overly large step cause instability in the physics. QoS and domain ID do not affect it.",
          },
        },
        {
          teach:
            "To narrow the reality gap, you can **randomize** parameters across runs, such as friction, mass, and sensor noise. A controller that works across all the variations is more likely to survive on real hardware.\n\nAlso **log** the same signals on the real robot and in simulation and compare. Differences point to what the model gets wrong.",
          question: {
            type: "truefalse",
            prompt: "Randomizing friction, mass, and noise across simulation runs can make a controller more robust.",
            answer: "true",
            explanation: "A controller tested across varied conditions is less likely to depend on one exact set of values that reality will not match.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rob-computer-vision",
    levels: [
      [
        {
          teach:
            "A digital image is a grid of numbers. Each cell is a **pixel**. In a grayscale image each pixel is one number for brightness, typically from 0 (black) to 255 (white). A color image stores three numbers per pixel, for red, green, and blue.\n\nComputer vision is writing programs that find meaning in those numbers: edges, shapes, objects, motion.",
          question: {
            type: "mcq",
            prompt: "In an 8-bit grayscale image, what does a pixel value of 255 mean?",
            options: ["White", "Black", "Pure red", "Missing data"],
            answer: "White",
            explanation: "0 is black and 255 is the brightest value, white, in an 8-bit grayscale image.",
          },
        },
        {
          teach:
            "A **camera** forms an image by letting light from the 3D world land on a flat sensor. A simple model is the **pinhole camera**: each point in the world projects along a straight line through one point onto the image.\n\nA key consequence is that **depth is lost**: a small close object and a large far object can look the same size in the image.",
          question: {
            type: "mcq",
            prompt: "What is lost when a 3D scene is projected into a single camera image?",
            options: ["Direct depth information", "All brightness", "All color", "The pixel grid"],
            answer: "Direct depth information",
            explanation: "A single image cannot tell if an object is small and near or large and far. Stereo cameras or other sensors help recover depth.",
          },
        },
        {
          teach:
            "**OpenCV** is a popular library for computer vision, with versions for C++ and Python. It can load an image, convert it to gray, blur it, and find edges in a few lines.\n\n```python\nimport cv2\nimg = cv2.imread(\"photo.png\")\ngray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)\n```\n\nNote that OpenCV orders color channels as **blue, green, red** (BGR) by default, not RGB.",
          question: {
            type: "mcq",
            prompt: "What channel order does OpenCV use by default for color images?",
            options: ["BGR", "RGB", "GRB", "RGBA"],
            answer: "BGR",
            explanation: "OpenCV stores blue first. Assuming RGB is a classic bug that swaps red and blue in colors.",
          },
        },
        {
          teach:
            "An **edge** is where brightness changes sharply, often the border of an object. An **edge detector** such as Canny finds these places and outputs a black and white image of outlines.\n\n```python\nedges = cv2.Canny(gray, 100, 200)\n```\n\nThe two numbers are thresholds that decide how strong a change must be to count as an edge.",
          question: {
            type: "truefalse",
            prompt: "An edge detector looks for sharp changes in brightness between neighboring pixels.",
            answer: "true",
            explanation: "Object borders usually show up as sudden brightness changes. It does not just look for the single brightest pixel.",
          },
        },
      ],
      [
        {
          teach:
            "**Features** are distinctive points in an image that can be found again in another image, such as corners and blobs. If you find the same feature in two frames, you can tell how the camera moved or match two views of the same object.\n\nOpenCV includes detectors such as ORB that produce a **descriptor** (a compact fingerprint) for each feature.",
          question: {
            type: "mcq",
            prompt: "What is a descriptor in feature matching?",
            options: ["A compact fingerprint of a feature's surroundings", "The file name of the image", "The camera's focal length", "A color value"],
            answer: "A compact fingerprint of a feature's surroundings",
            explanation: "Descriptors let you compare features between images to decide which ones are the same point.",
          },
        },
        {
          teach:
            "Matching compares descriptors between two images and keeps the closest pairs. Some matches are wrong, so you filter them, for example by only keeping a match that is clearly better than the second best.\n\nGood matches let you estimate how the camera moved between frames, a building block of **visual odometry** and mapping.",
          question: {
            type: "mcq",
            prompt: "Why filter feature matches?",
            options: ["Some matches are wrong and would corrupt the result", "To make images smaller", "To change the color order", "Because matching never works"],
            answer: "Some matches are wrong and would corrupt the result",
            explanation: "Wrong matches produce a wrong camera motion estimate. Filtering keeps the reliable ones.",
          },
        },
        {
          teach:
            "A real lens bends light, causing **distortion**: straight lines look curved, especially near the edges. **Calibration** finds the camera's numbers so you can fix this. The **intrinsics** are the focal length, the image center, and the distortion coefficients. You calibrate by photographing a checkerboard of known size from many angles.",
          question: {
            type: "mcq",
            prompt: "What do you photograph to calibrate a camera in the usual way?",
            options: ["A checkerboard of known size", "A blank wall", "A moving robot", "A lidar scan"],
            answer: "A checkerboard of known size",
            explanation: "The grid corners have known geometry, so the software can solve for the lens parameters.",
          },
        },
        {
          teach:
            "With calibration done, you can **undistort** images and turn pixels into rays in 3D. With two cameras a known distance apart (**stereo**), you can compute depth from the difference in where a point appears in each image, called **disparity**. A larger disparity means the point is closer.",
          question: {
            type: "truefalse",
            prompt: "In a stereo pair, a point with a large disparity is close to the cameras.",
            answer: "true",
            explanation: "Nearby points shift more between the two views. Distant points barely shift.",
          },
        },
      ],
      [
        {
          teach:
            "Vision depends on lighting. Shadows, glare, and changes between day and night alter pixel values, and a method tuned to one setting can fail in another. Fixed thresholds like the Canny numbers or a color range are especially fragile.\n\nGood practice is to collect test images from the real conditions the robot will meet, not only from a clean lab.",
          question: {
            type: "mcq",
            prompt: "A color-threshold detector works indoors but fails near a sunny window. What is the likely cause?",
            options: ["The lighting changed the pixel values", "The camera forgot its calibration", "OpenCV is out of date", "The image has too many pixels"],
            answer: "The lighting changed the pixel values",
            explanation: "Fixed thresholds assume similar lighting. Strong sun shifts colors and brightness outside the tuned range.",
          },
        },
        {
          teach:
            "Latency matters on a robot. A frame is exposed, transferred, decoded, processed, and then used, and each stage adds delay. The pose used to place what you see must match the **time the frame was captured**, not when processing ended.\n\nReducing the image size is a cheap way to speed up processing, at a cost in detail.",
          question: {
            type: "mcq",
            prompt: "Which timestamp should you use to place objects seen in a processed frame?",
            options: ["When the frame was captured", "When processing finished", "When the node started", "The current time at display"],
            answer: "When the frame was captured",
            explanation: "The scene was as seen at capture time. Using a later time puts objects in the wrong place for a moving robot.",
          },
        },
        {
          teach:
            "Calibration quality is measured by **reprojection error**: project known 3D points back into the image and measure the pixel distance to where they were really seen. A small error, ideally well under a pixel, means a good calibration.\n\nPoor error often comes from blurry images, too few angles, or a checkerboard that was not flat.",
          question: {
            type: "mcq",
            prompt: "What does a large reprojection error tell you?",
            options: ["The calibration is poor", "The camera is very good", "The lighting is perfect", "Depth is exact"],
            answer: "The calibration is poor",
            explanation: "A large error means the model does not match what the camera sees, so the calibration should be redone with better images.",
          },
        },
        {
          teach:
            "Classic methods (edges, features) are fast, explainable, and need no training data, but struggle with variety. **Learned** methods such as neural networks handle variety well but need data, compute, and careful testing. Many robots use both: classic methods for geometry, learned models for recognizing things.",
          question: {
            type: "truefalse",
            prompt: "Classic computer vision methods need no training data, while learned methods do.",
            answer: "true",
            explanation: "Edge and feature methods are hand-designed algorithms. Neural networks learn from labeled examples.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rob-edge-ai",
    levels: [
      [
        {
          teach:
            "A neural network is a program that learned its behavior from examples instead of hand-written rules. Show it many labeled photos and it learns to say \"cat\" or \"person\". Using a trained network on new input is called **inference**.\n\n**Edge AI** means running inference on the robot itself, the \"edge\", instead of sending data to a faraway server.",
          question: {
            type: "mcq",
            prompt: "What does edge AI mean?",
            options: ["Running inference on the robot's own device", "Training models in a data center only", "Using AI without any data", "Sending every frame to the cloud"],
            answer: "Running inference on the robot's own device",
            explanation: "The edge is where the data is produced. Edge AI keeps the model on the device rather than relying on a remote server.",
          },
        },
        {
          teach:
            "Why run on the robot? **Latency**: a network round trip adds delay and varies. **Reliability**: a robot in a tunnel or warehouse may lose connection. **Bandwidth**: video streams are large. **Privacy**: images never leave the device.\n\nThe cost is that the robot's computer is small, so the model must fit its limits.",
          question: {
            type: "mcq",
            prompt: "Which is a reason to run a model on the robot instead of the cloud?",
            options: ["It still works when the network drops", "Robot computers are always faster", "Models never need updates", "It needs no power"],
            answer: "It still works when the network drops",
            explanation: "On-device inference has no network dependency. Edge devices are usually less powerful than servers, not faster.",
          },
        },
        {
          teach:
            "**Jetson** is NVIDIA's family of small computers for robots. They combine a CPU with a **GPU**, a chip with many simple cores that runs the same math on lots of numbers at once, which is exactly what neural networks need.\n\nA GPU makes inference much faster than a CPU alone for most vision models, within a limited power budget.",
          question: {
            type: "truefalse",
            prompt: "A GPU helps neural networks run quickly because it does the same math on many numbers in parallel.",
            answer: "true",
            explanation: "Network layers are mostly large batches of identical multiply-add operations, which suits a GPU's many cores.",
          },
        },
        {
          teach:
            "A model has a **size** (how much memory its weights take) and a **speed** (how long one inference takes). Bigger models are usually more accurate and slower. Speed is often quoted as **FPS**, frames per second.\n\nIf a model takes 50 ms per frame, it can process at most 20 frames per second.",
          question: {
            type: "output",
            prompt: "One inference takes 50 ms. What is the maximum frame rate?",
            code: "latency_s = 0.050\nfps = 1 / latency_s",
            options: ["20", "50", "5", "0.05"],
            answer: "20",
            explanation: "1 divided by 0.05 is 20. Reading 50 ms as 50 FPS mixes up time per frame with frames per second.",
          },
        },
      ],
      [
        {
          teach:
            "Models are usually trained in a framework such as PyTorch on a big machine, then **exported** to a format the edge device can run efficiently. **ONNX** is a common exchange format. On NVIDIA devices, **TensorRT** can then build an optimized **engine** for that specific hardware.\n\nThe flow: train, export, optimize, deploy.",
          question: {
            type: "mcq",
            prompt: "What is the usual order to get a model onto a Jetson?",
            options: ["Train, export, optimize for the device, deploy", "Deploy, train, export", "Optimize, then collect data, then deploy", "Export, then train, then deploy"],
            answer: "Train, export, optimize for the device, deploy",
            explanation: "You need a trained model before you can export it, and the optimized engine is built for the target device before deployment.",
          },
        },
        {
          teach:
            "**Quantization** stores weights and computes with fewer bits: FP16 uses 16-bit floating point, and INT8 uses 8-bit integers. Both cut memory and usually speed up inference, with a small accuracy cost that you must measure.\n\nAn INT8 weight takes one byte, versus four bytes for the usual 32-bit float.",
          question: {
            type: "fill",
            prompt: "How many bytes does one INT8 weight take?",
            answer: "1|1 byte|one|one byte",
            explanation: "8 bits is one byte. A 32-bit float takes four bytes, so INT8 weights use a quarter of the memory.",
          },
        },
        {
          teach:
            "Inference is not just the model. A real pipeline has **preprocessing** (resize the image, normalize values), the **model**, and **postprocessing** (turn raw outputs into boxes and labels, remove duplicates). Each stage takes time, and preprocessing on the CPU can be the slow part.\n\nMeasure each stage separately before deciding what to optimize.",
          question: {
            type: "mcq",
            prompt: "Inference feels slow. What is the best first step?",
            options: ["Time each pipeline stage separately", "Replace the whole model", "Buy a bigger battery", "Lower the camera resolution blindly"],
            answer: "Time each pipeline stage separately",
            explanation: "The slow part may be pre or postprocessing rather than the model, so measure before changing anything.",
          },
        },
        {
          teach:
            "Edge devices have **power modes**. A Jetson can run in lower power settings that limit clock speeds to save battery and heat, which slows inference. Check the current mode when numbers look worse than expected.\n\nAlso run a few **warm-up** inferences before timing, since the first runs are slower while memory and kernels load.",
          question: {
            type: "mcq",
            prompt: "Why run a few warm-up inferences before measuring speed?",
            options: ["The first runs are slower due to one-time setup", "Warm-up trains the model", "It lowers the power mode", "It raises accuracy"],
            answer: "The first runs are slower due to one-time setup",
            explanation: "Initial runs include loading and setup costs, so timing them overstates the steady-state latency.",
          },
        },
      ],
      [
        {
          teach:
            "Always report **tail latency**, not just the average. A model that averages 30 ms but sometimes takes 200 ms causes a robot to act on stale detections in those moments. Look at the 99th percentile (p99), the time that 99 percent of runs stay under.\n\nFor a control or safety feature the worst cases matter more than the average.",
          question: {
            type: "mcq",
            prompt: "Why look at p99 latency instead of only the average?",
            options: ["Rare slow runs can still cause bad robot behavior", "p99 is always lower than the average", "The average cannot be computed", "p99 is the same as the minimum"],
            answer: "Rare slow runs can still cause bad robot behavior",
            explanation: "The average hides occasional spikes. A robot reacting late in those spikes can still fail.",
          },
        },
        {
          teach:
            "Accuracy measured on a dataset can drop on the real robot: different lighting, camera angle, motion blur, and objects the training data never contained. This is **distribution shift**.\n\nCollect samples from the real deployment, check where the model fails, and add that data to training. Confidence scores help, but a model can be confidently wrong.",
          question: {
            type: "mcq",
            prompt: "A model scores well on its test set but misses objects on the robot. What is the most likely cause?",
            options: ["Real conditions differ from the training data", "The test set was too accurate", "Inference is deterministic", "GPUs forget weights"],
            answer: "Real conditions differ from the training data",
            explanation: "A mismatch between training data and deployment is the classic cause. A good test score only holds for similar data.",
          },
        },
        {
          teach:
            "Edge devices have shared memory and thermal limits. Running several models, a camera pipeline, and the rest of the robot software together can exceed memory or overheat, causing the system to **throttle** (slow itself down) or crash.\n\nBudget memory and compute for the whole system, and test under full load for a long time, not just a short demo.",
          question: {
            type: "truefalse",
            prompt: "A model that is fast in a short demo can slow down later if the device overheats and throttles.",
            answer: "true",
            explanation: "Sustained load heats the device, which then reduces clock speeds. Long tests under full load reveal this.",
          },
        },
        {
          teach:
            "Always keep a **fallback**. If the model fails, is too slow, or returns low confidence, the robot should degrade safely: slow down, stop, or use another sensor, rather than trusting a bad output.\n\nNever let a learned model be the only barrier between the robot and a collision. Pair it with a simple, predictable safety layer.",
          question: {
            type: "mcq",
            prompt: "What should be the robot's behavior if the model output is missing or low confidence?",
            options: ["Fall back to a safe behavior such as slowing or stopping", "Keep driving at full speed", "Trust the last output forever", "Guess at random"],
            answer: "Fall back to a safe behavior such as slowing or stopping",
            explanation: "A safe default prevents a bad output from becoming a collision. Trusting stale output is the worst case.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rob-navigation",
    levels: [
      [
        {
          teach:
            "**Autonomous navigation** is a robot getting from A to B on its own. It answers three questions: **Where am I?** (localization), **What is around me?** (mapping), and **How do I get there?** (planning).\n\nA fourth job runs constantly underneath: following the plan and avoiding things that appear.",
          question: {
            type: "mcq",
            prompt: "Which question does localization answer?",
            options: ["Where am I?", "How do I get there?", "How fast should the motor spin?", "What color is the wall?"],
            answer: "Where am I?",
            explanation: "Localization finds the robot's pose. Planning decides how to get to the goal.",
          },
        },
        {
          teach:
            "A **map** is the robot's model of the world. A common type is an **occupancy grid**: the floor is split into small squares, and each square is marked free, occupied, or unknown.\n\nIt is simple to build from a lidar and simple to search, which is why planners use it.",
          question: {
            type: "mcq",
            prompt: "In an occupancy grid, what does an \"unknown\" cell mean?",
            options: ["The robot has not observed that spot yet", "The cell is definitely free", "The cell is definitely a wall", "The grid is corrupted"],
            answer: "The robot has not observed that spot yet",
            explanation: "Unknown is different from free. It means there is no information, so a careful planner treats it with caution.",
          },
        },
        {
          teach:
            "**Path planning** finds a route through the map from the start to the goal that avoids obstacles. A well-known method is **A\\***, which explores cells in order of how promising they look, balancing distance already traveled against a guess of distance remaining.\n\nThe result is a list of waypoints the robot should follow.",
          question: {
            type: "truefalse",
            prompt: "A path planner outputs a route through free space, typically as a list of waypoints.",
            answer: "true",
            explanation: "Planning produces the route. Separate control code follows it by commanding the wheels.",
          },
        },
        {
          teach:
            "Planning and driving are separate. The **global planner** finds a full route using the whole map. The **local planner** (or controller) follows it for the next few seconds and reacts to new obstacles like a person stepping in front.\n\nThis split lets the global plan be slow and thorough while the local part stays fast.",
          question: {
            type: "mcq",
            prompt: "A person suddenly steps in front of the robot. Which part reacts first?",
            options: ["The local planner", "The global planner", "The map file", "The URDF"],
            answer: "The local planner",
            explanation: "The local planner runs fast on recent sensor data. The global planner updates more slowly.",
          },
        },
      ],
      [
        {
          teach:
            "**Nav2** is the navigation stack for ROS 2. You give it a goal pose, and it combines a map, localization, a global planner, a local controller, and recovery behaviors to drive the robot there. You can send a goal from the command line or from your own code using an **action**, since navigation takes a while and reports progress.",
          question: {
            type: "mcq",
            prompt: "Why is a navigation goal sent as an action?",
            options: ["It takes a while and provides feedback and a result", "Actions are faster than topics", "Services cannot carry numbers", "Only actions use the map"],
            answer: "It takes a while and provides feedback and a result",
            explanation: "Actions are made for long-running goals with progress feedback. Speed of the transport is not the reason.",
          },
        },
        {
          teach:
            "Localization against a known map is commonly done with **AMCL** (adaptive Monte Carlo localization). It keeps many guesses of the robot's pose, called **particles**, scores each against the lidar scan, and keeps the ones that fit the map best.\n\nYou usually give it an **initial pose** so it starts near the truth.",
          question: {
            type: "mcq",
            prompt: "In AMCL, what is a particle?",
            options: ["One guess of the robot's pose", "One lidar beam", "One map cell", "One wheel tick"],
            answer: "One guess of the robot's pose",
            explanation: "Many pose guesses are weighted by how well they match the scan. Lidar beams and cells are the data they are scored against.",
          },
        },
        {
          teach:
            "To make a map you use **SLAM** (simultaneous localization and mapping): the robot builds the map while working out where it is within it. You drive the robot around, and the SLAM node outputs an occupancy grid. Then you save the map and reuse it later for localization.",
          question: {
            type: "fill",
            prompt: "What does the S in SLAM stand for?",
            answer: "simultaneous",
            explanation: "SLAM is simultaneous localization and mapping: both happen at the same time because each needs the other.",
          },
        },
        {
          teach:
            "A **costmap** is a grid that scores how bad it is to be in each cell. Obstacles are high cost, and cells near obstacles get a graded cost through **inflation**, so the planner keeps a safe distance. The robot's footprint (its size) is used so it does not clip corners.\n\nThe global and local planners each use their own costmap.",
          question: {
            type: "mcq",
            prompt: "What does costmap inflation do?",
            options: ["Adds cost near obstacles so paths keep a safe margin", "Makes the map bigger on disk", "Speeds up the lidar", "Removes obstacles"],
            answer: "Adds cost near obstacles so paths keep a safe margin",
            explanation: "Inflation spreads cost outward from obstacles. The planner then prefers routes that stay clear of them.",
          },
        },
      ],
      [
        {
          teach:
            "Navigation failures usually trace to a layer below. If localization is wrong, the robot thinks it is somewhere else and every plan is off. If the transforms are wrong, obstacles show up in the wrong place. If sensors are noisy, the costmap fills with ghost obstacles.\n\nDebug from the bottom up: transforms, sensors, localization, costmaps, then planners.",
          question: {
            type: "mcq",
            prompt: "The robot drives into a wall it was supposed to avoid. Which is the best order to debug?",
            options: ["Transforms and sensors first, planner last", "Planner first", "Wheel color first", "Retrain the map file"],
            answer: "Transforms and sensors first, planner last",
            explanation: "Planners depend on correct inputs. Checking frames, sensor data, and localization first finds most root causes.",
          },
        },
        {
          teach:
            "Robots can get **stuck**: in a narrow gap, oscillating between two options, or in a spot where the costmap marks every move as blocked. Nav2 includes **recovery behaviors** such as clearing the costmap, spinning in place, or backing up, which are tried when progress stops.\n\nTuning means balancing safety margins against the ability to fit through tight spaces.",
          question: {
            type: "mcq",
            prompt: "A robot refuses to pass a doorway it physically fits through. Which is a plausible cause?",
            options: ["Inflation is too large so the gap looks blocked", "The lidar is too accurate", "The goal is too close", "The map is too small to save"],
            answer: "Inflation is too large so the gap looks blocked",
            explanation: "Large inflation radii cover a narrow gap with high cost, so the planner treats it as impassable.",
          },
        },
        {
          teach:
            "Localization can **lose track** in long featureless corridors, where every scan looks alike, or after being picked up and moved (the **kidnapped robot** problem). Symmetry in the map causes ambiguity, so particles split between several places.\n\nHelp with extra information such as odometry, an IMU, or fiducial markers, and give a recovery path such as re-setting the initial pose.",
          question: {
            type: "mcq",
            prompt: "Why is a long, plain corridor hard for lidar localization?",
            options: ["Every scan looks alike so position along it is ambiguous", "Lidar cannot see walls", "Corridors have no floor", "AMCL only works outdoors"],
            answer: "Every scan looks alike so position along it is ambiguous",
            explanation: "Without distinctive features, many positions along the corridor match the scan equally well.",
          },
        },
        {
          teach:
            "Test navigation in simulation first, then in a controlled real space, and log everything: poses, plans, costmaps, and goal results. Track **success rate**, **time to goal**, and **number of recoveries** across many runs.\n\nOne successful run proves little. A change that helps one route can hurt another, so compare on the same set of goals.",
          question: {
            type: "truefalse",
            prompt: "One successful navigation run is enough evidence that a configuration change is an improvement.",
            answer: "false",
            explanation: "A single run can succeed by luck. Many runs over the same goals show whether the change really helps.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rob-realtime",
    levels: [
      [
        {
          teach:
            "A **control loop** runs again and again at a fixed rate: read sensors, compute, write outputs. A loop at **1 kHz** runs 1000 times per second, so each pass has a **period** of 1 ms.\n\nThe controller math assumes passes are evenly spaced. If they are not, the control gets worse, even if the average rate is right.",
          question: {
            type: "output",
            prompt: "A loop runs at 500 Hz. What is its period?",
            code: "rate_hz = 500\nperiod_ms = 1000 / rate_hz",
            options: ["2 ms", "0.5 ms", "5 ms", "500 ms"],
            answer: "2 ms",
            explanation: "Period is the inverse of the rate: 1000 ms divided by 500 is 2 ms. 0.5 mixes up the direction of the division.",
          },
        },
        {
          teach:
            "**Jitter** is variation in when each pass actually starts. A loop meant to start every 1 ms that sometimes starts at 1.0 ms and sometimes at 1.8 ms has jitter. A **deadline miss** is when a pass is not finished by the time it was due.\n\nReal-time cares about the worst case, not the average.",
          question: {
            type: "mcq",
            prompt: "What is jitter?",
            options: ["Variation in when each loop pass starts", "The speed of the CPU", "The size of the program", "A sensor offset"],
            answer: "Variation in when each loop pass starts",
            explanation: "Jitter is timing variation. A loop with the right average rate can still have bad jitter.",
          },
        },
        {
          teach:
            "A normal Linux system is built for throughput and fairness, not for guaranteed timing. Your control process can be paused at any moment while the kernel runs other work: disk, network, other programs. That pause could be a few microseconds or several milliseconds.\n\nA general desktop operating system gives **no guarantee** about when your code runs.",
          question: {
            type: "truefalse",
            prompt: "A standard Linux kernel guarantees that a process runs exactly when its timer fires.",
            answer: "false",
            explanation: "Standard scheduling is not designed for a hard worst-case bound, so a process can be delayed by other work.",
          },
        },
        {
          teach:
            "Two common answers. Put the tightest loop on a **microcontroller with an RTOS**, which is built for predictable timing. Or make Linux more predictable with **real-time scheduling** and the **PREEMPT_RT** kernel patch set, for loops that must run on the main computer.\n\nChoose by how tight the deadline is and how much computing the loop needs.",
          question: {
            type: "mcq",
            prompt: "A 20 kHz current loop must never miss a deadline. Where does it most sensibly run?",
            options: ["On a microcontroller", "As a normal Linux process", "In a web browser", "In the planner node"],
            answer: "On a microcontroller",
            explanation: "A microcontroller can give very predictable timing at that rate. Normal Linux scheduling cannot guarantee it.",
          },
        },
      ],
      [
        {
          teach:
            "To run a loop at a fixed rate, wait until an **absolute time**, not for a fixed sleep. Sleeping 1 ms after each pass makes the period 1 ms plus the work time, so it drifts.\n\n```cpp\nnext += std::chrono::milliseconds(1);\n// do work here\nstd::this_thread::sleep_until(next);\n```\n\nThe next wake time is computed from the previous one, so errors do not accumulate.",
          question: {
            type: "mcq",
            prompt: "Why use `sleep_until` with a running target time instead of `sleep_for(1ms)` after the work?",
            options: ["The period does not drift by the work time", "It uses less memory", "It makes the work faster", "It removes jitter completely"],
            answer: "The period does not drift by the work time",
            explanation: "Sleeping for a fixed amount after the work adds the work time to every period. A target time keeps the schedule steady, though jitter can still occur.",
          },
        },
        {
          teach:
            "On Linux you can request **real-time scheduling** for a thread, such as `SCHED_FIFO`, with a high priority. A thread under that policy runs ahead of normal threads and keeps the CPU until it blocks or a higher real-time thread preempts it.\n\n```bash\nchrt -f 80 ./controller\n```\n\nIt needs permission, and a real-time thread that never blocks can freeze the machine.",
          question: {
            type: "mcq",
            prompt: "What is the risk of a `SCHED_FIFO` thread that never blocks?",
            options: ["It can starve lower-priority work and stall the system", "It uses no CPU", "It slows its own priority down", "It is killed automatically at once"],
            answer: "It can starve lower-priority work and stall the system",
            explanation: "Real-time threads win against normal threads, so one that never yields can leave nothing else able to run on that CPU.",
          },
        },
        {
          teach:
            "**`ros2_control`** is the ROS 2 framework for running hardware control loops. It splits the system into **hardware interfaces** (talk to motors and sensors), **controllers** (the math, like a velocity or joint controller), and a **controller manager** that runs them in one periodic loop: read, update, write.\n\nThe update rate is a configured parameter.",
          question: {
            type: "mcq",
            prompt: "In `ros2_control`, what does the controller manager do?",
            options: ["Runs the read, update, write cycle at a set rate", "Draws the robot in the simulator", "Stores the map", "Compiles the URDF"],
            answer: "Runs the read, update, write cycle at a set rate",
            explanation: "It owns the periodic loop that reads the hardware, runs the controllers, and writes the commands.",
          },
        },
        {
          teach:
            "Keep the real-time loop **free of unbounded operations**: no memory allocation with `new` or `malloc`, no file or network I/O, no waiting on locks that other slow code holds. Each can take an unpredictable amount of time.\n\nPre-allocate everything at startup, and pass data to non-real-time code through a lock-free queue or a bounded buffer.",
          question: {
            type: "fill",
            prompt: "Where should memory for the real-time loop be allocated: at startup or inside the loop?",
            answer: "at startup|startup|before the loop",
            explanation: "Allocation inside the loop can take unpredictable time. Allocating once up front keeps each pass bounded.",
          },
        },
      ],
      [
        {
          teach:
            "**Priority inversion** happens when a high-priority thread waits for a lock held by a low-priority thread, and a medium-priority thread keeps preempting the low one. The high-priority thread is effectively blocked by the medium one.\n\nA standard fix is **priority inheritance**: the lock holder temporarily takes the priority of the highest waiter so it can finish quickly.",
          question: {
            type: "mcq",
            prompt: "What does priority inheritance do?",
            options: ["Boosts the lock holder to the waiter's priority", "Lowers all priorities equally", "Removes the lock entirely", "Runs threads on separate machines"],
            answer: "Boosts the lock holder to the waiter's priority",
            explanation: "The holder runs sooner, releases the lock, and the high-priority thread can proceed instead of being starved by medium threads.",
          },
        },
        {
          teach:
            "Hidden latency sources on a real-time Linux system include **page faults** (memory fetched on first use), **CPU frequency scaling**, **interrupts** from other devices, and **cache** effects. Common mitigations: lock memory with `mlockall`, pin the thread to a CPU core, and disable frequency scaling.\n\nThen **measure** instead of guessing.",
          question: {
            type: "mcq",
            prompt: "What does locking memory with `mlockall` protect against?",
            options: ["Page faults causing unexpected delays", "Battery drain", "Network loss", "Compile errors"],
            answer: "Page faults causing unexpected delays",
            explanation: "Locked memory stays in RAM and is already mapped, so the loop does not stall waiting for pages to load.",
          },
        },
        {
          teach:
            "To measure real-time performance on Linux, a common tool is `cyclictest`, which repeatedly sleeps and records how late it wakes up. Run it under realistic load for hours and look at the **maximum** latency, not the average.\n\n```bash\nsudo cyclictest -p 80 -t 1 -i 1000\n```\n\nThe worst case during your test is the number your design must tolerate.",
          question: {
            type: "mcq",
            prompt: "Which number from a latency test matters most for a real-time design?",
            options: ["The maximum observed latency", "The average latency", "The minimum latency", "The number of tests"],
            answer: "The maximum observed latency",
            explanation: "Real-time is about the worst case. The average hides the rare long delays that cause deadline misses.",
          },
        },
        {
          teach:
            "Handle a missed deadline deliberately. Detect it by comparing the actual time between passes to the expected period, then decide: skip this cycle, run with the last good command, or stop safely if misses persist.\n\nIn a controller, always use the **measured** `dt` for any integral or derivative, not the nominal period.",
          question: {
            type: "truefalse",
            prompt: "A control loop should use the measured elapsed time for its integral and derivative, not just the nominal period.",
            answer: "true",
            explanation: "If a pass is late, the nominal period understates the real elapsed time and makes the math wrong.",
          },
        },
      ],
    ],
  },
  {
    skillId: "rob-embedded-ml",
    levels: [
      [
        {
          teach:
            "**TinyML** is machine learning on very small devices: microcontrollers with tens to hundreds of kilobytes of memory, running on a battery. Instead of a camera feed it might handle sensor data like vibration, sound, or motion.\n\nThe goal is a small model that answers a simple question, such as \"is this a cough?\" or \"is this motor failing?\", right on the device.",
          question: {
            type: "mcq",
            prompt: "What is TinyML?",
            options: ["Machine learning on very small, low-power devices", "A tiny dataset", "A small screen for robots", "A model with one layer only"],
            answer: "Machine learning on very small, low-power devices",
            explanation: "It refers to the hardware scale: microcontrollers with little memory and power, not to a particular dataset size.",
          },
        },
        {
          teach:
            "A microcontroller has limited **flash** (where the program and model are stored) and **RAM** (working memory used while running). A model's weights live in flash, and the temporary values computed during inference live in RAM.\n\nBoth must fit, with room left for the rest of your firmware.",
          question: {
            type: "mcq",
            prompt: "Where do a model's weights usually live on a microcontroller?",
            options: ["Flash", "A hard disk", "The cloud", "A register only"],
            answer: "Flash",
            explanation: "Weights are constants stored with the program in flash. RAM holds the temporary values created while inference runs.",
          },
        },
        {
          teach:
            "A model with 20,000 weights stored as 32-bit floats needs 4 bytes each:\n\n```text\n20,000 x 4 bytes = 80,000 bytes (about 80 KB)\n```\n\nIf the weights are stored as 8-bit integers instead, each takes 1 byte, giving 20,000 bytes. This is why shrinking the number format matters so much on small chips.",
          question: {
            type: "output",
            prompt: "How many bytes do 20,000 INT8 weights take?",
            code: "weights = 20000\nbytes_per_weight = 1\ntotal = weights * bytes_per_weight",
            options: ["20,000", "80,000", "2,000", "160,000"],
            answer: "20,000",
            explanation: "One byte per INT8 weight gives 20,000 bytes. 80,000 would be the 32-bit float size.",
          },
        },
        {
          teach:
            "Inference on a microcontroller is just code: take the input numbers, run them through the layers (mostly multiplies and adds), produce output numbers. There is no operating system, no large library, often no floating-point hardware.\n\nBecause of this the model is usually **converted into a compact format** and run by a small inference library built for microcontrollers.",
          question: {
            type: "truefalse",
            prompt: "Inference on a microcontroller is mostly multiplies and adds applied to input numbers, layer by layer.",
            answer: "true",
            explanation: "Neural network layers boil down to arithmetic on arrays of numbers, which small chips can do with the right library.",
          },
        },
      ],
      [
        {
          teach:
            "The usual workflow: **collect** data from the real sensor, **train** a small model on a computer, **quantize** it, **convert** it to a compact file, and **embed** it in firmware as a C array. TensorFlow Lite for Microcontrollers is a common runtime for this.\n\nThe device only runs inference. Training stays on the computer.",
          question: {
            type: "mcq",
            prompt: "Where does model training normally happen in TinyML?",
            options: ["On a computer, not on the microcontroller", "On the microcontroller itself", "Inside the sensor", "In the bootloader"],
            answer: "On a computer, not on the microcontroller",
            explanation: "Training needs far more memory and compute than a microcontroller has. The device only runs the finished model.",
          },
        },
        {
          teach:
            "Raw sensor data is usually turned into **features** before it reaches the model. For sound or vibration, you might take a short window of samples and compute its frequency content. Features make the model smaller and the problem easier.\n\nThe windowing and feature code must be **identical** in training and on the device, or the model sees data it was never trained on.",
          question: {
            type: "mcq",
            prompt: "Why must feature extraction match between training and the device?",
            options: ["The model expects the same kind of input it was trained on", "It saves flash space", "The compiler requires it", "It makes training faster"],
            answer: "The model expects the same kind of input it was trained on",
            explanation: "A mismatch gives the model inputs from a different distribution, so its outputs become unreliable.",
          },
        },
        {
          teach:
            "The runtime needs a block of RAM called a **tensor arena** for all the intermediate values. You choose its size at build time, as a fixed array:\n\n```cpp\nconstexpr int kArenaSize = 20 * 1024;\nalignas(16) uint8_t arena[kArenaSize];\n```\n\nToo small and initialization fails. Too big and you waste RAM your firmware needs.",
          question: {
            type: "mcq",
            prompt: "What goes wrong if the tensor arena is too small?",
            options: ["The model cannot be allocated and fails to run", "The model becomes more accurate", "Flash fills up", "Nothing, the arena grows automatically"],
            answer: "The model cannot be allocated and fails to run",
            explanation: "The arena is fixed in size at build time, so the runtime cannot grow it. Too small an arena means allocation fails.",
          },
        },
        {
          teach:
            "Always check on-device results against the computer. Feed the same input to the original model and to the quantized one on the device, and compare outputs. Small differences are normal after quantization, but large ones mean a conversion or input scaling bug.\n\nMeasure **inference time** and **RAM use** on the real chip too, since the computer cannot predict them.",
          question: {
            type: "fill",
            prompt: "Where should you measure inference time: on the computer or on the real chip?",
            answer: "on the real chip|real chip|the chip|device|on the device",
            explanation: "Timing depends on the actual processor and memory, so numbers from your computer do not transfer.",
          },
        },
      ],
      [
        {
          teach:
            "Set a **budget** early: flash, RAM, latency, and energy per inference. Write them down as limits, such as \"model under 60 KB, arena under 24 KB, inference under 10 ms\". Then every model change is checked against the budget instead of discovered too late.\n\nThe cheapest wins usually come from a smaller input and fewer layers, before fancy tricks.",
          question: {
            type: "mcq",
            prompt: "Why set explicit budgets for flash, RAM, and latency early?",
            options: ["Changes can be checked against limits before they fail on hardware", "Budgets make models more accurate", "They remove the need to test on device", "They are required by the compiler"],
            answer: "Changes can be checked against limits before they fail on hardware",
            explanation: "Limits turn vague worries into pass or fail checks. They do not improve accuracy or replace on-device testing.",
          },
        },
        {
          teach:
            "Quantization has a cost. INT8 shrinks the model and speeds it up, but accuracy can drop, especially for models with wide value ranges. **Post-training quantization** uses a small sample of real data to pick the ranges, called **calibration**. If accuracy drops too much, **quantization-aware training** simulates it during training.",
          question: {
            type: "mcq",
            prompt: "What is calibration in post-training quantization?",
            options: ["Using sample data to choose value ranges", "Adjusting the clock speed", "Aligning two sensors", "Training the model again from scratch"],
            answer: "Using sample data to choose value ranges",
            explanation: "Calibration measures typical activation ranges on real samples so values map well to 8-bit integers.",
          },
        },
        {
          teach:
            "A model on a device that runs continuously must also be efficient in **power**. Running the model on every sample drains the battery. A common pattern is a cheap **trigger** (a simple threshold on the sensor) that wakes the model only when something interesting might be happening.\n\nThe chip sleeps the rest of the time.",
          question: {
            type: "mcq",
            prompt: "Why use a cheap trigger before running the model?",
            options: ["It saves power by running the model only when needed", "It makes the model larger", "It replaces the sensor", "It disables quantization"],
            answer: "It saves power by running the model only when needed",
            explanation: "The trigger is cheap, and the model is the costly part, so running it less often extends battery life.",
          },
        },
        {
          teach:
            "Test the model on **real deployment conditions**: different people, mounting positions, noise, temperature. Data from a lab setup often does not cover them, so a model that scored well can behave badly in the field.\n\nAlso handle unknown inputs. A classifier always picks one of its classes, so add a threshold on confidence or an \"other\" class.",
          question: {
            type: "truefalse",
            prompt: "A classifier will always output one of its known classes, even for inputs unlike anything it was trained on.",
            answer: "true",
            explanation: "Without a confidence check or an \"other\" class, the model has no way to say it does not know.",
          },
        },
      ],
    ],
  },
];
