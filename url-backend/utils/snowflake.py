# utils/snowflake.py
import time


class SnowflakeGenerator:
    def __init__(self, datacenter_id=1, machine_id=1):
        # We set a custom "Epoch" (Start of time) to Jan 1, 2024 to save bits
        self.twepoch = 1704067200000

        self.datacenter_id = datacenter_id
        self.machine_id = machine_id
        self.sequence = 0
        self.last_timestamp = -1

    def _wait_for_next_millis(self, last_timestamp):
        timestamp = int(time.time() * 1000)
        while timestamp <= last_timestamp:
            timestamp = int(time.time() * 1000)
        return timestamp

    def generate(self) -> int:
        timestamp = int(time.time() * 1000)

        if timestamp < self.last_timestamp:
            raise Exception("Clock moved backwards. Refusing to generate ID.")

        if timestamp == self.last_timestamp:
            # If multiple requests hit in the exact same millisecond, increment sequence
            self.sequence = (self.sequence + 1) & 4095  # 4095 is max for 12 bits
            if self.sequence == 0:
                # Sequence overflowed, wait for the next millisecond
                timestamp = self._wait_for_next_millis(self.last_timestamp)
        else:
            self.sequence = 0

        self.last_timestamp = timestamp

        # Bitwise shift to pack the data into a 64-bit integer
        return ((timestamp - self.twepoch) << 22) | \
            (self.datacenter_id << 17) | \
            (self.machine_id << 12) | \
            self.sequence


# Create a singleton instance for the app to use
id_generator = SnowflakeGenerator(datacenter_id=1, machine_id=1)