import { humanInTheLoopMiddleware } from "langchain";

const humanInTheLoopMw = humanInTheLoopMiddleware({
  interruptOn: {
    create_travel_booking: {
      allowedDecisions: ["approve", "reject"],
      description:
        "🚨 Creating this travel booking requires approval ('approve'/'reject')",
    },
  },
  descriptionPrefix: "Tool execution pending approval",
});

export const getMiddlewares = async () => {
  return [humanInTheLoopMw];
};