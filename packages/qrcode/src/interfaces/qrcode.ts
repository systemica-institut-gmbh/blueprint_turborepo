export interface IGenerateQrCode {
  paymentAmount: number;
  invoiceNumber: string;
  BIC?: string;
  CreditorName?: string;
  IBAN?: string;
}
