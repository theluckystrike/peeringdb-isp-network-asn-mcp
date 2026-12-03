# peeringdb-isp-network-asn-mcp

Live PeeringDB ISP network ASN lookups, global Internet Exchange Points (IXPs), carrier-neutral colocation facilities, ASN peering port inventories, and telecom organizations over Model Context Protocol (MCP). Network engineers, BGP peering coordinators, and cloud infrastructure teams can inspect interconnection footprints with zero API keys and zero sign-up. It connects right away.

## Hosted endpoint

Point any Streamable HTTP MCP client at the free hosted Cloudflare Worker endpoint.

```text
https://peeringdb-isp-network-asn-mcp.lipmichal.workers.dev/mcp
```

## Available tools

| Tool | Purpose |
| --- | --- |
| `lookup_network_by_asn` | Look up an ISP, CDN, or enterprise network by ASN or name, including peering policy, IRR AS-SET, and prefix counts |
| `search_internet_exchanges` | Search global Internet Exchange Points (IXPs) filtered by name, city, or 2-letter country code |
| `search_colocation_facilities` | Find carrier-neutral data centers and colocation facilities by name, city, country, or CLLI code |
| `get_network_peering_exchanges` | List the IXP LAN ports, IPv4/IPv6 peering addresses, and port speeds where an ASN is connected |
| `search_telecom_organizations` | Search telecom carriers, IXP operators, and network organizations by name or country |

## Client configuration

Add the remote URL to Claude Desktop, Cursor, or VS Code MCP settings.

```json
{
  "mcpServers": {
    "peeringdb-isp-network-asn": {
      "url": "https://peeringdb-isp-network-asn-mcp.lipmichal.workers.dev/mcp"
    }
  }
}
```

## Run locally over stdio

You can also run the server locally on Node 20 or newer over stdio.

```bash
npm install
npm run build
npm start
```

## Compliance and reliability

Every upstream request queries `www.peeringdb.com/api/` with a polite `User-Agent` header (`mcpstamp-peeringdb/1.0 (hello@mcpstamp.com)`) and automatic retry on transient network or 5xx errors. Cloudflare edge caching applies only to HTTP 2xx responses, so upstream faults don't linger in cache. All five tools declare read-only, non-destructive, idempotent, open-world annotations, and the Worker negotiates protocol version `2026-07-28` down to the SDK version cleanly.

## More MCP Servers and Readiness Check

This server belongs to the public MCP directory maintained by MCPStamp and Zovo.

- [Free live-data MCP directory](https://www.mcpstamp.com/free-servers/) with hosted keyless endpoints and client setup guides.
- [Free MCP readiness checker](https://www.mcpstamp.com/check/) to score any MCP server for Claude, ChatGPT, and registry submission.
- [MCP Readiness Audit ($490)](https://www.mcpstamp.com/services/#audit) for teams shipping a production server who want a hands-on security, schema, and store review.
- [Zovo Pro MCP Bundle ($39 one-time)](https://mcp.zovo.one/buy/bundle?src=gh.peeringdb-isp-network-asn-mcp) with hosted commercial servers and priority endpoints.
