import { reportHands } from "#/trials/index.ts";
import { MACHINES, machineIndex } from "#/tuning/index.ts";

const [id = "all", late = "12"] = process.argv.slice(2);
reportHands(
  id === "all" ? MACHINES.map((_, i) => i) : id.split(",").map(machineIndex),
  Number(late),
);
