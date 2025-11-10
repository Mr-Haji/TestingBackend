import { BaseTransformer, TransformResult } from './base';

export interface MongoTenant {
  _id: string;
  domain: string;
  title: string;
  bank?: {
    name: string;
    number: string;
  };
  styles: {
    brandLogo?: string;
    logoIcon?: string;
    favicon?: string;
    primaryColor?: string;
    secondaryColor?: string;
    primaryColorAlt?: string;
    secondaryColorAlt?: string;
    linkColor?: string;
    backgroundColor?: string;
  };
  tenant_rate: number;
  pack?: string;
}

export interface PostgresTenant {
  _id: string;
  domain: string;
  title: string;
  bank_name?: string;
  bank_number?: string;
  styles: string; // JSONB
  tenant_rate: number;
  pack?: string;
}

export class TenantTransformer extends BaseTransformer<MongoTenant, PostgresTenant> {
  transform(source: MongoTenant): TransformResult<PostgresTenant> {
    try {
      const transformed: PostgresTenant = {
        _id: source._id,
        domain: source.domain,
        title: source.title,
        bank_name: source.bank?.name,
        bank_number: source.bank?.number,
        styles: JSON.stringify(source.styles),
        tenant_rate: source.tenant_rate,
        pack: source.pack
      };

      return {
        success: true,
        data: transformed
      };
    } catch (error) {
      return {
        success: false,
        error: `Failed to transform tenant ${source._id}: ${error}`
      };
    }
  }
}
