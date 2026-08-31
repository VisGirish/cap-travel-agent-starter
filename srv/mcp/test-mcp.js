import { MultiServerMCPClient } from "@langchain/mcp-adapters";

const mcpClient = new MultiServerMCPClient({
  mcpServers: {
    "customer-mcp": {
      url: "http://localhost:4005/mcp/customer",
    },
  },
});

const tools = await mcpClient.getTools(["customer-mcp"]);

console.log("MCP tools discovered:");

for (const tool of tools) {
  console.log(`- ${tool.name}`);
}
