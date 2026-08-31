import { Command, INTERRUPT, isInterrupted } from "@langchain/langgraph";
import cds from "@sap/cds";
import { createNewTask, createTaskUpdate } from "./a2a-utils.js";

const LOG = cds.log("a2a-agent");

export class LangChainAgentExecutor {
  #agent;

  constructor(agent) {
    this.#agent = agent;
  }

  async execute(ctx, eventBus) {
    const userMessage = ctx.userMessage;
    const existingTask = ctx.task;
    const taskId = existingTask?.id || cds.utils.uuid();
    const contextId =
      userMessage.contextId || existingTask?.contextId || cds.utils.uuid();

    const textParts = userMessage.parts.filter((part) => part.kind === "text");
    const messageText = textParts.map((part) => part.text).join(" ");

    LOG.info(
      `Executing agent with contextId: ${contextId} and taskId: ${taskId} for userMessage: ${messageText}`,
    );

    const config = {
      context: {
        id: cds.context?.id,
        user: cds.context?.user?.id,
        tenant: cds.context?.tenant,
      },
      configurable: {
        thread_id: contextId,
      },
    };

    if (!existingTask) {
      eventBus.publish(createNewTask(contextId, taskId, userMessage));
    }

    eventBus.publish(
      createTaskUpdate(contextId, taskId, "Thinking...", "working"),
    );

    try {
      const state = await this.#agent.graph.getState(config);

      let res;
      if (ctx.task || state.tasks.length > 0) {
        // A pending interrupt can be one of two kinds:
        //  1) an approval-style interrupt from humanInTheLoopMiddleware
        //     (create_travel_booking) — value has an `actionRequests` array
        //  2) an ask_human interrupt (raw interrupt() call) — value has a
        //     plain `question` string
        // We inspect the pending interrupt's value shape to decide how to
        // resume, since each expects a differently shaped resume payload.
        const pendingInterrupt = state.tasks[0]?.interrupts?.[0]?.value;
        const isApprovalInterrupt =
          pendingInterrupt &&
          typeof pendingInterrupt === "object" &&
          "actionRequests" in pendingInterrupt;

        if (isApprovalInterrupt) {
          const decision = messageText.toLowerCase().includes("approve")
            ? "approve"
            : messageText.toLowerCase().includes("reject")
              ? "reject"
              : messageText;
          res = await this.#agent.invoke(
            new Command({
              resume: { decisions: [{ type: decision }] }, // or "reject"
            }),
            config,
          );
        } else {
          // ask_human interrupt — resume with the user's free-text answer directly
          res = await this.#agent.invoke(
            new Command({ resume: messageText }),
            config,
          );
        }
      } else {
        res = await this.#agent.invoke(
          {
            messages: [{ role: "user", content: messageText }],
            userId: cds.context?.user?.id,
            tenantId: cds.context?.tenant,
          },
          config,
        );
      }

      // Print the conversation for debugging - to know skills, tools being invoked
      for (const message of res.messages) {
        console.log(`${message._getType()}: ${message.content}`);
      }

      if (isInterrupted(res)) {
        const requests = [];
        for (const i of res[INTERRUPT]) {
          if (i.value?.actionRequests) {
            // approval-style interrupt (from humanInTheLoopMiddleware)
            for (const actionRequest of i.value.actionRequests) {
              requests.push(actionRequest.description);
            }
          } else if (i.value?.question) {
            // ask_human-style interrupt (raw interrupt() call)
            requests.push(i.value.question);
          }
        }
        const msg = requests.join("\n");
        eventBus.publish(
          createTaskUpdate(contextId, taskId, msg, "input-required"),
        );
      } else {
        const msg = res.messages[res.messages.length - 1].content;
        eventBus.publish(createTaskUpdate(contextId, taskId, msg, "completed"));
      }
    } catch (error) {
      LOG.error(`Error executing agent: ${error}`);
      eventBus.publish(
        createTaskUpdate(contextId, taskId, `Error: ${error}`, "failed"),
      );
    }

    eventBus.finished();
  }

  cancelTask = async (taskId, eventBus) => {};
}
