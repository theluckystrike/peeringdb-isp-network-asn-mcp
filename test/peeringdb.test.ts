import { describe, expect, it } from 'vitest';
import {
  getNetworkPeeringExchanges,
  InputError,
  lookupNetworkByAsn,
  searchColocationFacilities,
  searchInternetExchanges,
  searchTelecomOrganizations,
} from '../src/core.js';
import { normalizeProtocolVersion } from '../src/worker.js';
import { TOOL_INFO } from '../src/tools.js';
import type { FetchText } from '../src/types.js';

const NET_JSON = JSON.stringify({
  data: [
    {
      id: 4224,
      org_id: 4715,
      asn: 13335,
      name: 'Cloudflare',
      aka: '',
      website: 'https://www.cloudflare.com',
      irr_as_set: 'ARIN::AS13335:AS-CLOUDFLARE',
      info_type: 'Content',
      info_traffic: '100+ Tbps',
      info_ratio: 'Heavy Outbound',
      info_scope: 'Global',
      info_prefixes4: 80000,
      info_prefixes6: 5000,
      policy_general: 'Open',
      policy_contracts: 'Not Required',
      looking_glass: '',
    },
  ],
});

const IX_JSON = JSON.stringify({
  data: [
    {
      id: 1,
      name: 'Equinix Ashburn',
      name_long: 'Equinix Internet Exchange Ashburn',
      city: 'Ashburn',
      country: 'US',
      region_continent: 'North America',
      media: 'Ethernet',
      proto_ipv6: true,
      proto_unicast: true,
      website: 'https://ix.equinix.com',
      net_count: 350,
      fac_count: 15,
    },
  ],
});

const FAC_JSON = JSON.stringify({
  data: [
    {
      id: 1,
      name: 'Equinix DC1-DC15 - Ashburn',
      org_name: 'Equinix, Inc.',
      clli: 'ASBNVA',
      address1: '21715 Filigree Ct',
      city: 'Ashburn',
      state: 'VA',
      country: 'US',
      zipcode: '20147',
      latitude: 39.016,
      longitude: -77.459,
      net_count: 530,
      ix_count: 9,
      carrier_count: 14,
      website: 'http://www.equinix.com/',
    },
  ],
});

const NETIXLAN_JSON = JSON.stringify({
  data: [
    {
      id: 31605,
      ix_id: 577,
      name: 'AMS-IX Hong Kong',
      asn: 13335,
      speed: 10000,
      ipaddr4: '103.247.139.50',
      ipaddr6: '2001:df0:296::a501:3335:2',
      is_rs_peer: false,
      bfd_support: false,
      operational: true,
    },
  ],
});

const ORG_JSON = JSON.stringify({
  data: [
    {
      id: 2,
      name: 'Equinix, Inc.',
      aka: '',
      city: 'Redwood City',
      state: 'CA',
      country: 'US',
      website: 'http://www.equinix.com',
    },
  ],
});

const mockFetch: FetchText = async (url) => {
  if (url.includes('/api/net?')) return NET_JSON;
  if (url.includes('/api/ix?')) return IX_JSON;
  if (url.includes('/api/fac?')) return FAC_JSON;
  if (url.includes('/api/netixlan?')) return NETIXLAN_JSON;
  if (url.includes('/api/org?')) return ORG_JSON;
  throw new Error(`Unexpected URL: ${url}`);
};

describe('peeringdb-isp-network-asn-mcp', () => {
  it('registers all 5 expected tools', () => {
    expect(TOOL_INFO.map((t) => t.name)).toEqual([
      'lookup_network_by_asn',
      'search_internet_exchanges',
      'search_colocation_facilities',
      'get_network_peering_exchanges',
      'search_telecom_organizations',
    ]);
  });

  it('lookupNetworkByAsn returns parsed ASN network profile', async () => {
    const res = await lookupNetworkByAsn(mockFetch, { asn: 13335 });
    expect(res.count).toBe(1);
    expect(res.networks[0].name).toBe('Cloudflare');
    expect(res.networks[0].peering_policy).toBe('Open');
  });

  it('lookupNetworkByAsn requires asn or name', async () => {
    await expect(lookupNetworkByAsn(mockFetch, {})).rejects.toThrow(InputError);
  });

  it('lookupNetworkByAsn rejects invalid ASN', async () => {
    await expect(lookupNetworkByAsn(mockFetch, { asn: 0 })).rejects.toThrow(InputError);
  });

  it('searchInternetExchanges returns matching IXPs', async () => {
    const res = await searchInternetExchanges(mockFetch, { city: 'Ashburn', country: 'us' });
    expect(res.count).toBe(1);
    expect(res.exchanges[0].name).toBe('Equinix Ashburn');
    expect(res.source_url).toContain('country=US');
  });

  it('searchInternetExchanges rejects empty filter set', async () => {
    await expect(searchInternetExchanges(mockFetch, {})).rejects.toThrow(InputError);
  });

  it('searchColocationFacilities queries by CLLI and city', async () => {
    const res = await searchColocationFacilities(mockFetch, { city: 'Ashburn', clli: 'asbnva' });
    expect(res.count).toBe(1);
    expect(res.facilities[0].clli).toBe('ASBNVA');
    expect(res.source_url).toContain('clli__icontains=ASBNVA');
  });

  it('getNetworkPeeringExchanges lists IXP peering ports for ASN', async () => {
    const res = await getNetworkPeeringExchanges(mockFetch, { asn: 13335, operational_only: true });
    expect(res.count).toBe(1);
    expect(res.peering_ports[0].speed_mbps).toBe(10000);
    expect(res.source_url).toContain('operational=true');
  });

  it('searchTelecomOrganizations returns matching organizations', async () => {
    const res = await searchTelecomOrganizations(mockFetch, { name: 'Equinix' });
    expect(res.count).toBe(1);
    expect(res.organizations[0].name).toBe('Equinix, Inc.');
  });

  it('searchTelecomOrganizations rejects invalid country code', async () => {
    await expect(searchTelecomOrganizations(mockFetch, { country: 'USA' })).rejects.toThrow(InputError);
  });

  it('normalizeProtocolVersion clamps 2026-07-28 to SDK version', () => {
    const req = new Request('https://example.com/mcp', {
      method: 'POST',
      headers: { 'mcp-protocol-version': '2026-07-28' },
    });
    const norm = normalizeProtocolVersion(req);
    expect(norm.headers.get('mcp-protocol-version')).not.toBe('2026-07-28');
  });
});
