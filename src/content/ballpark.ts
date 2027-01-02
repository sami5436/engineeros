// Numbers worth having in your head. Chosen to be fixed by a standard, physics or arithmetic,
// or to be a stable rule of thumb (marked "typical"), so they do not go stale.

export interface BallparkItem {
  id: string;
  prompt: string;
  unit: string;
  answer: number;
  range: [lo: number, hi: number]; // slider ends, log scale
  why: string; // where the number comes from and when you need it
}

export const ballpark: BallparkItem[] = [
  { id: "cache-line", prompt: "Size of one cache line on a typical x86 desktop CPU", unit: "bytes", answer: 64, range: [1, 1000000], why: "Two threads writing different variables in the same 64 bytes still fight over the line. That is false sharing, and `alignas(64)` is the usual cure." },
  { id: "tick-wrap", prompt: "Days until a 32 bit unsigned millisecond counter wraps around", unit: "days", answer: 49.7, range: [0.001, 10000], why: "2^32 ms is 4,294,967 seconds. It is why devices that run for weeks fail at seven weeks, and why tick math should use unsigned subtraction." },
  { id: "fiber-km-ms", prompt: "Distance light covers in optical fiber in one millisecond", unit: "km", answer: 200, range: [1, 10000000], why: "Light in glass moves at about two thirds of its speed in vacuum. Divide a cable's length by 200 to get the lowest possible one way delay in ms." },
  { id: "three-nines", prompt: "Downtime per year allowed by 99.9% availability", unit: "hours", answer: 8.77, range: [0.01, 1000], why: "A year is about 8,766 hours and 0.1% of that is 8.77. Each extra nine divides it by ten, so five nines leaves about 5 minutes." },
  { id: "uart-bytes", prompt: "Payload per second over a UART at 115,200 baud, 8N1", unit: "bytes/s", answer: 11520, range: [10, 300000], why: "8N1 sends 10 bits for each byte: start, 8 data, stop. An 80 character log line takes about 7 ms, longer than many control loops." },

  { id: "dram", prompt: "Typical time to read a value from main memory on a desktop CPU", unit: "ns", answer: 100, range: [0.001, 100000], why: "A hit in L1 takes about 1 ns. A trip to DRAM costs around a hundred times more, which is why data layout often beats clever code." },
  { id: "can-classic", prompt: "Top bit rate of classical CAN", unit: "kbit/s", answer: 1000, range: [1, 100000000], why: "Classical CAN tops out at 1 Mbit/s with 8 data bytes per frame. CAN FD raises the data phase speed and carries up to 64 bytes." },
  { id: "cortex-irq", prompt: "Cycles from interrupt to handler on a Cortex-M4 with zero wait state memory", unit: "cycles", answer: 12, range: [1, 10000], why: "The hardware pushes 8 registers on its own in those 12 cycles. Slower numbers in practice come from flash wait states and code that masks interrupts." },
  { id: "llm-70b-fp16", prompt: "Memory for the weights of a 70 billion parameter model in 16 bit precision", unit: "GB", answer: 140, range: [0.01, 10000], why: "Parameters times bytes per parameter: 70 billion times 2. Quantized to 4 bits it is 35 GB. The KV cache comes on top." },
  { id: "car-100ms", prompt: "How far a car at 100 km/h travels in 100 ms", unit: "m", answer: 2.78, range: [0.01, 100000], why: "100 km/h is 27.8 m/s. Every 100 ms of perception delay costs nearly three meters before the brakes even start." },

  { id: "adc-lsb", prompt: "Voltage of one step on a 12 bit ADC with a 3.3 V reference", unit: "mV", answer: 0.806, range: [1e-05, 1000], why: "3.3 V split into 4,096 steps. If your supply has 10 mV of noise, the bottom three or four bits are mostly telling you about the supply." },
  { id: "page-size", prompt: "Default memory page size on x86-64 Linux", unit: "bytes", answer: 4096, range: [16, 10000000], why: "Protection, sharing and page faults all work in 4 KB units. Huge pages of 2 MB cut TLB misses for big buffers." },
  { id: "ssd-read", prompt: "Typical time for one random 4 KB read from an NVMe SSD", unit: "µs", answer: 100, range: [0.1, 10000000], why: "About a thousand times slower than DRAM and about a hundred times faster than a spinning disk. Real drives land between roughly 50 and 150." },
  { id: "gps-ns", prompt: "Position error caused by a 1 nanosecond GPS clock error", unit: "cm", answer: 30, range: [0.0001, 100000], why: "Light travels 30 cm in a nanosecond. The same rule sets LiDAR accuracy and the length of a clock trace." },
  { id: "i2c-fast", prompt: "Clock rate of I2C Fast mode", unit: "kHz", answer: 400, range: [1, 10000000], why: "Standard mode is 100 kHz, Fast is 400 and Fast mode Plus is 1,000. Reading 14 bytes from an IMU at 400 kHz takes about 0.4 ms." },

  { id: "disk-seek", prompt: "Typical time for one random read on a 7,200 RPM hard drive", unit: "ms", answer: 10, range: [0.001, 10000], why: "The platter turns once every 8.3 ms, so half a turn plus a head move lands near 10. This one number shaped decades of database design." },
  { id: "float-digits", prompt: "Largest integer a 32 bit float can count to by ones without skipping", unit: "", answer: 16777216, range: [1000, 10000000000], why: "That is 2^24, from 24 bits of precision. After it, adding 1 changes nothing. A float holding milliseconds stalls after 4.7 hours." },
  { id: "pcie5", prompt: "Rough one way bandwidth of a PCIe 5.0 x16 slot", unit: "GB/s", answer: 63, range: [0.001, 10000], why: "32 GT/s across 16 lanes, after encoding. GPU memory is tens of times faster, so moving data across the bus is often the real bottleneck." },
  { id: "mars-delay", prompt: "Shortest one way signal delay between Earth and Mars", unit: "minutes", answer: 3, range: [0.001, 1000], why: "At closest approach, about 55 million km. At the far side it is about 22 minutes. That gap is why rovers need autonomy." },
  { id: "branch-miss", prompt: "Typical cost of a branch mispredict on a modern desktop CPU", unit: "cycles", answer: 15, range: [1, 10000], why: "The pipeline is thrown away and refilled, usually 10 to 20 cycles. Random branches in a hot loop are worth removing. Predictable ones are nearly free." },

  { id: "mtu", prompt: "Largest TCP payload in one standard Ethernet frame, IPv4, no options", unit: "bytes", answer: 1460, range: [10, 10000000], why: "1,500 byte MTU, less 20 for IP and 20 for TCP. Going just over a multiple of this costs an extra packet." },
  { id: "int32-seconds", prompt: "Years until a signed 32 bit count of seconds overflows", unit: "years", answer: 68, range: [0.001, 100000], why: "2^31 seconds. Counting from 1970 gives January 2038. Embedded devices shipping today may still be in service then." },
  { id: "h100-power", prompt: "Maximum power of one NVIDIA H100 SXM module", unit: "W", answer: 700, range: [1, 100000], why: "Eight of them draw 5.6 kW before CPUs, fans and networking. Power and cooling limit how fast data centers can grow." },
  { id: "coin-cell", prompt: "Years a 225 mAh coin cell lasts at a steady 10 µA", unit: "years", answer: 2.57, range: [0.001, 1000], why: "225,000 µAh divided by 10 µA is 22,500 hours. Sleep current decides battery life far more than the busy moments do." },
  { id: "apollo-ram", prompt: "Erasable memory in the Apollo Guidance Computer", unit: "words", answer: 2048, range: [10, 100000000], why: "2,048 words of 16 bits, about 4 KB. It ran a priority scheduler that shed low priority work during the Apollo 11 landing alarms." },

  { id: "loop-1khz", prompt: "Clock cycles available per pass of a 1 kHz control loop on a 168 MHz microcontroller", unit: "cycles", answer: 168000, range: [100, 100000000000], why: "168 million divided by 1,000. It sounds like a lot until one blocking I2C read eats 40% of it." },
  { id: "us-europe", prompt: "Typical round trip time between California and the Netherlands", unit: "ms", answer: 150, range: [0.1, 10000], why: "More than half is physics: about 9,000 km each way in glass. Routing adds the rest. Chatty protocols that need five round trips feel broken here." },
  { id: "double-int", prompt: "Significant decimal digits you can trust in a 64 bit double", unit: "digits", answer: 15, range: [1, 1000], why: "53 bits of precision is 15 to 17 digits. A 32 bit float gives about 6 to 7, which is too few for latitude in centimeters." },
  { id: "lidar-200", prompt: "Time for a LiDAR pulse to reach a wall 200 m away and return", unit: "µs", answer: 1.33, range: [0.001, 10000], why: "400 m at the speed of light. It limits how often one laser can fire without echoes overlapping: about 750,000 times a second." },
  { id: "h100-bw", prompt: "Memory bandwidth of one NVIDIA H100 SXM", unit: "GB/s", answer: 3350, range: [1, 1000000], why: "Generating a token reads every weight once. 3,350 GB/s over a 35 GB model caps one stream near 95 tokens per second, whatever the FLOPS." },

  { id: "usb2", prompt: "Signalling rate of USB 2.0 High Speed", unit: "Mbit/s", answer: 480, range: [0.001, 1000000], why: "Real payload is closer to 40 MB/s after protocol overhead. Full Speed, common on small microcontrollers, is 12 Mbit/s." },
  { id: "human-reaction", prompt: "Typical human reaction time to something they see", unit: "ms", answer: 250, range: [1, 10000000], why: "Anything under about 100 ms feels instant in an interface. It is also why a person cannot be the safety backup for a fast machine." },
  { id: "gps-alt", prompt: "Altitude of GPS satellites", unit: "km", answer: 20200, range: [10, 10000000], why: "Signals take about 67 ms to arrive and are weaker than the background noise. Receivers recover them by correlating with a known code." },
  { id: "five-nines", prompt: "Downtime per year allowed by 99.999% availability", unit: "minutes", answer: 5.26, range: [1e-05, 10000], why: "No human can wake up, log in and fix something in that budget. Five nines means recovery is automatic." },
  { id: "l1", prompt: "Typical size of the L1 data cache on one desktop CPU core", unit: "KB", answer: 32, range: [0.1, 100000], why: "Commonly 32 or 48 KB. If your inner loop's working set fits, it runs at full speed. That is why blocked matrix multiplication works." },

  { id: "ethernet-min", prompt: "Most minimum size packets per second on 10 gigabit Ethernet", unit: "million/s", answer: 14.88, range: [0.001, 10000], why: "A 64 byte frame takes 84 bytes of wire time with preamble and gap. That leaves 67 ns per packet, less than one DRAM miss." },
  { id: "gps-relativity", prompt: "How much faster GPS satellite clocks run each day due to relativity", unit: "µs/day", answer: 38, range: [0.01, 10000000], why: "Weaker gravity adds 45 and orbital speed removes 7. Left uncorrected, position would drift by about 11 km a day." },
  { id: "sec-day", prompt: "Seconds in one day", unit: "s", answer: 86400, range: [1, 100000000], why: "Round it to 100,000 for quick estimates. One million requests a day is only about 12 a second on average." },
  { id: "do178-a", prompt: "Objectives to satisfy for DO-178C Level A, the strictest airborne software level", unit: "objectives", answer: 71, range: [1, 1000000], why: "Level A is for software whose failure could be catastrophic. Level D has 26. Much of the cost is evidence, not code." },
  { id: "nyquist-audio", prompt: "Sampling rate of CD audio", unit: "Hz", answer: 44100, range: [100, 100000000], why: "Just over twice the 20 kHz limit of human hearing. The same rule applies to your IMU: sample above twice the fastest vibration, or filter it out first." },
];
