export type ProfileRole = 'CLIENT' | 'SUPPLIER';
export type AppRole = ProfileRole | 'ADMIN';

export type CurrentUser = {
  accountId: string;
  email: string;
  role: ProfileRole | null;
  isAdmin: boolean;
  supplierCompanyId: string | null;
};

