// Tool registry shared by the stdio and Cloudflare Worker entries.
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import {
  getNetworkPeeringExchanges,
  InputError,
  lookupNetworkByAsn,
  REPO,
  searchColocationFacilities,
  searchInternetExchanges,
  searchTelecomOrganizations,
} from './core.js';
import type { FetchText } from './types.js';

export const VERSION = '1.0.0';

export const META = {
  alias: 'peeringdb-isp-network-asn',
  metaDescription:
    'Live PeeringDB ISP network ASN lookups, Internet Exchange Points (IXPs), colocation facilities, peering ports, and telecom organizations over MCP.',
  intro:
    'Live PeeringDB ISP network ASN lookups, global Internet Exchange Points (IXPs), carrier-neutral colocation facilities, peering ports, and telecom organizations.',
};

export const TOOL_INFO = [
  {
    name: 'lookup_network_by_asn',
    blurb: 'Look up an ISP, CDN, or enterprise network by ASN or name, including peering policy, IRR AS-SET, and prefix counts.',
  },
  {
    name: 'search_internet_exchanges',
    blurb: 'Search global Internet Exchange Points (IXPs) filtered by name, city, or 2-letter country code.',
  },
  {
    name: 'search_colocation_facilities',
    blurb: 'Find carrier-neutral data centers and colocation facilities by name, city, country, or CLLI code.',
  },
  {
    name: 'get_network_peering_exchanges',
    blurb: 'List the IXP LAN ports, IPv4/IPv6 peering addresses, and port speeds where an ASN is connected.',
  },
  {
    name: 'search_telecom_organizations',
    blurb: 'Search telecom carriers, IXP operators, and network organizations by name or country.',
  },
];

const RO = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: true } as const;

function ok(data: Record<string, unknown> & { summary: string }) {
  return {
    content: [{ type: 'text' as const, text: `${data.summary}\n\n${JSON.stringify(data, null, 2)}` }],
    structuredContent: data,
  };
}

function fail(e: unknown) {
  const msg = e instanceof Error ? e.message : String(e);
  return {
    isError: true,
    content: [{ type: 'text' as const, text: `${e instanceof InputError ? 'Error' : 'Upstream PeeringDB API error'}: ${msg}` }],
  };
}

const wrap = <A>(fn: (a: A) => Promise<Record<string, unknown> & { summary: string }>) => async (a: A) => {
  try {
    return ok(await fn(a));
  } catch (e) {
    return fail(e);
  }
};

export function createServer(fetchText: FetchText): McpServer {
  const server = new McpServer({ name: REPO, version: VERSION });

  server.registerTool(
    'lookup_network_by_asn',
    {
      title: 'Look up ISP or enterprise network by ASN',
      description:
        'Query PeeringDB for an ISP, CDN, or enterprise Autonomous System by ASN or organization name, returning peering policy, IRR AS-SET, and IPv4/IPv6 prefix counts.',
      inputSchema: {
        asn: z.number().int().min(1).max(4294967295).optional().describe('Autonomous System Number (e.g. 13335 for Cloudflare, 15169 for Google).'),
        name: z.string().optional().describe('Network name substring search (e.g. "Cloudflare", "Akamai").'),
        limit: z.number().int().min(1).max(50).optional().describe('Maximum networks to return (default 10).'),
      },
      annotations: { title: 'Look up ISP or enterprise network by ASN', ...RO },
    },
    wrap((a: any) => lookupNetworkByAsn(fetchText, a))
  );

  server.registerTool(
    'search_internet_exchanges',
    {
      title: 'Search global Internet Exchange Points (IXPs)',
      description:
        'Search PeeringDB for Internet Exchange Points (IXPs) by name, city, or 2-letter ISO country code.',
      inputSchema: {
        name: z.string().optional().describe('IXP name substring (e.g. "DE-CIX", "Equinix", "LINX").'),
        city: z.string().optional().describe('City name (e.g. "Ashburn", "Frankfurt", "Amsterdam").'),
        country: z.string().length(2).optional().describe('2-letter ISO country code (e.g. "US", "DE", "GB").'),
        limit: z.number().int().min(1).max(50).optional().describe('Maximum IXPs to return (default 20).'),
      },
      annotations: { title: 'Search global Internet Exchange Points (IXPs)', ...RO },
    },
    wrap((a: any) => searchInternetExchanges(fetchText, a))
  );

  server.registerTool(
    'search_colocation_facilities',
    {
      title: 'Search colocation data center facilities',
      description:
        'Search PeeringDB for carrier-neutral data centers and colocation facilities by name, city, country, or CLLI code.',
      inputSchema: {
        name: z.string().optional().describe('Facility name substring (e.g. "Equinix", "Digital Realty").'),
        city: z.string().optional().describe('City name (e.g. "Ashburn", "London").'),
        country: z.string().length(2).optional().describe('2-letter ISO country code (e.g. "US", "GB").'),
        clli: z.string().optional().describe('Telecom CLLI code substring (e.g. "ASBNVA").'),
        limit: z.number().int().min(1).max(50).optional().describe('Maximum facilities to return (default 20).'),
      },
      annotations: { title: 'Search colocation data center facilities', ...RO },
    },
    wrap((a: any) => searchColocationFacilities(fetchText, a))
  );

  server.registerTool(
    'get_network_peering_exchanges',
    {
      title: 'Get IXP peering ports for an ASN',
      description:
        'List the Internet Exchange LAN connections, IPv4/IPv6 peering addresses, route-server status, and port speeds for a given ASN.',
      inputSchema: {
        asn: z.number().int().min(1).max(4294967295).describe('Autonomous System Number (e.g. 13335).'),
        operational_only: z.boolean().optional().describe('Filter to operational peering ports only.'),
        limit: z.number().int().min(1).max(100).optional().describe('Maximum peering port records to return (default 30).'),
      },
      annotations: { title: 'Get IXP peering ports for an ASN', ...RO },
    },
    wrap((a: any) => getNetworkPeeringExchanges(fetchText, a))
  );

  server.registerTool(
    'search_telecom_organizations',
    {
      title: 'Search telecom and network organizations',
      description:
        'Search PeeringDB organizations (ISPs, IXP operators, data center providers) by name or 2-letter country code.',
      inputSchema: {
        name: z.string().optional().describe('Organization name substring (e.g. "Equinix", "Cloudflare").'),
        country: z.string().length(2).optional().describe('2-letter ISO country code (e.g. "US", "DE").'),
        limit: z.number().int().min(1).max(50).optional().describe('Maximum organizations to return (default 20).'),
      },
      annotations: { title: 'Search telecom and network organizations', ...RO },
    },
    wrap((a: any) => searchTelecomOrganizations(fetchText, a))
  );

  return server;
}
