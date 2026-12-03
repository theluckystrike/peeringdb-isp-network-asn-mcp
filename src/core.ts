// Pure domain logic for PeeringDB (www.peeringdb.com/api) public REST API.
import type { FetchText } from './types.js';

export const REPO = 'peeringdb-isp-network-asn-mcp';
export const BUNDLE_URL = `https://mcp.zovo.one/buy/bundle?src=gh.${REPO}`;
export const CHECK_URL = 'https://www.mcpstamp.com/check/';
export const SERVICES_URL = 'https://www.mcpstamp.com/services/#audit';
export const FREE_SERVERS_URL = 'https://www.mcpstamp.com/free-servers/';

export const PDB_BASE = 'https://www.peeringdb.com/api';

export class InputError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'InputError';
  }
}

function validateAsn(asn: number): number {
  const n = Math.trunc(asn);
  if (!Number.isFinite(n) || n < 1 || n > 4294967295) {
    throw new InputError('asn must be a valid positive 32-bit Autonomous System Number (1 to 4294967295).');
  }
  return n;
}

function validateCountry(country: string): string {
  const c = country.trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(c)) {
    throw new InputError('country must be a 2-letter ISO country code (e.g. "US", "DE", "GB").');
  }
  return c;
}

export async function lookupNetworkByAsn(
  fetchText: FetchText,
  args: { asn?: number; name?: string; limit?: number }
) {
  if (args.asn === undefined && (!args.name || !args.name.trim())) {
    throw new InputError('Provide either asn (e.g. 13335) or name (e.g. "Cloudflare").');
  }
  const params = new URLSearchParams();
  if (args.asn !== undefined) {
    params.set('asn', String(validateAsn(args.asn)));
  }
  if (args.name?.trim()) {
    params.set('name__icontains', args.name.trim());
  }
  const limit = Math.min(Math.max(Math.trunc(args.limit ?? 10), 1), 50);
  params.set('limit', String(limit));

  const url = `${PDB_BASE}/net?${params.toString()}`;
  const data = JSON.parse(await fetchText(url, { cacheTtl: 1800 }));
  const rows: any[] = data?.data ?? [];
  const networks = rows.map((r: any) => ({
    id: r.id ?? null,
    org_id: r.org_id ?? null,
    asn: r.asn ?? null,
    name: r.name ?? null,
    aka: r.aka || null,
    website: r.website || null,
    irr_as_set: r.irr_as_set || null,
    network_type: r.info_type || null,
    traffic_levels: r.info_traffic || null,
    traffic_ratio: r.info_ratio || null,
    scope: r.info_scope || null,
    ipv4_prefixes: r.info_prefixes4 ?? null,
    ipv6_prefixes: r.info_prefixes6 ?? null,
    peering_policy: r.policy_general || null,
    policy_contracts: r.policy_contracts || null,
    looking_glass: r.looking_glass || null,
  }));

  return {
    summary: `Found ${networks.length} PeeringDB network(s) matching ${args.asn ? `AS${args.asn}` : `"${args.name}"`}.`,
    count: networks.length,
    networks,
    source_url: url,
  };
}

export async function searchInternetExchanges(
  fetchText: FetchText,
  args: { name?: string; city?: string; country?: string; limit?: number } = {}
) {
  const params = new URLSearchParams();
  if (args.name?.trim()) params.set('name__icontains', args.name.trim());
  if (args.city?.trim()) params.set('city__icontains', args.city.trim());
  if (args.country?.trim()) params.set('country', validateCountry(args.country));
  if (!args.name && !args.city && !args.country) {
    throw new InputError('Provide at least one filter: name, city, or country.');
  }
  const limit = Math.min(Math.max(Math.trunc(args.limit ?? 20), 1), 50);
  params.set('limit', String(limit));

  const url = `${PDB_BASE}/ix?${params.toString()}`;
  const data = JSON.parse(await fetchText(url, { cacheTtl: 3600 }));
  const rows: any[] = data?.data ?? [];
  const exchanges = rows.map((r: any) => ({
    id: r.id ?? null,
    name: r.name ?? null,
    name_long: r.name_long || null,
    city: r.city ?? null,
    country: r.country ?? null,
    region: r.region_continent ?? null,
    media: r.media ?? null,
    ipv6_supported: r.proto_ipv6 ?? null,
    unicast_supported: r.proto_unicast ?? null,
    website: r.website || null,
    net_count: r.net_count ?? null,
    fac_count: r.fac_count ?? null,
  }));

  return {
    summary: `Found ${exchanges.length} Internet Exchange Point(s) (IXPs).`,
    count: exchanges.length,
    exchanges,
    source_url: url,
  };
}

export async function searchColocationFacilities(
  fetchText: FetchText,
  args: { name?: string; city?: string; country?: string; clli?: string; limit?: number } = {}
) {
  const params = new URLSearchParams();
  if (args.name?.trim()) params.set('name__icontains', args.name.trim());
  if (args.city?.trim()) params.set('city__icontains', args.city.trim());
  if (args.country?.trim()) params.set('country', validateCountry(args.country));
  if (args.clli?.trim()) params.set('clli__icontains', args.clli.trim().toUpperCase());
  if (!args.name && !args.city && !args.country && !args.clli) {
    throw new InputError('Provide at least one filter: name, city, country, or clli.');
  }
  const limit = Math.min(Math.max(Math.trunc(args.limit ?? 20), 1), 50);
  params.set('limit', String(limit));

  const url = `${PDB_BASE}/fac?${params.toString()}`;
  const data = JSON.parse(await fetchText(url, { cacheTtl: 3600 }));
  const rows: any[] = data?.data ?? [];
  const facilities = rows.map((r: any) => ({
    id: r.id ?? null,
    name: r.name ?? null,
    org_name: r.org_name ?? null,
    clli: r.clli || null,
    address1: r.address1 || null,
    city: r.city ?? null,
    state: r.state || null,
    country: r.country ?? null,
    zipcode: r.zipcode || null,
    latitude: r.latitude ?? null,
    longitude: r.longitude ?? null,
    net_count: r.net_count ?? null,
    ix_count: r.ix_count ?? null,
    carrier_count: r.carrier_count ?? null,
    website: r.website || null,
  }));

  return {
    summary: `Found ${facilities.length} colocation facility(ies).`,
    count: facilities.length,
    facilities,
    source_url: url,
  };
}

export async function getNetworkPeeringExchanges(
  fetchText: FetchText,
  args: { asn: number; operational_only?: boolean; limit?: number }
) {
  const asn = validateAsn(args.asn);
  const limit = Math.min(Math.max(Math.trunc(args.limit ?? 30), 1), 100);
  const params = new URLSearchParams({ asn: String(asn), limit: String(limit) });
  if (args.operational_only) params.set('operational', 'true');

  const url = `${PDB_BASE}/netixlan?${params.toString()}`;
  const data = JSON.parse(await fetchText(url, { cacheTtl: 1800 }));
  const rows: any[] = data?.data ?? [];
  const ports = rows.map((r: any) => ({
    id: r.id ?? null,
    ix_id: r.ix_id ?? null,
    exchange_name: r.name ?? null,
    asn: r.asn ?? null,
    speed_mbps: r.speed ?? null,
    ipaddr4: r.ipaddr4 || null,
    ipaddr6: r.ipaddr6 || null,
    is_route_server_peer: r.is_rs_peer ?? null,
    bfd_support: r.bfd_support ?? null,
    operational: r.operational ?? null,
  }));

  return {
    summary: `Retrieved ${ports.length} IXP peering port(s) for AS${asn}.`,
    asn,
    count: ports.length,
    peering_ports: ports,
    source_url: url,
  };
}

export async function searchTelecomOrganizations(
  fetchText: FetchText,
  args: { name?: string; country?: string; limit?: number } = {}
) {
  const params = new URLSearchParams();
  if (args.name?.trim()) params.set('name__icontains', args.name.trim());
  if (args.country?.trim()) params.set('country', validateCountry(args.country));
  if (!args.name && !args.country) {
    throw new InputError('Provide at least one filter: name or country.');
  }
  const limit = Math.min(Math.max(Math.trunc(args.limit ?? 20), 1), 50);
  params.set('limit', String(limit));

  const url = `${PDB_BASE}/org?${params.toString()}`;
  const data = JSON.parse(await fetchText(url, { cacheTtl: 3600 }));
  const rows: any[] = data?.data ?? [];
  const organizations = rows.map((r: any) => ({
    id: r.id ?? null,
    name: r.name ?? null,
    aka: r.aka || null,
    city: r.city || null,
    state: r.state || null,
    country: r.country || null,
    website: r.website || null,
  }));

  return {
    summary: `Found ${organizations.length} telecom/network organization(s).`,
    count: organizations.length,
    organizations,
    source_url: url,
  };
}
