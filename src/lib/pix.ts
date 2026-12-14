/** Payload Pix "copia e cola" (BR Code estático, padrão EMV do Banco Central). */
function tlv(id: string, v: string) {
  return id + String(v.length).padStart(2, "0") + v;
}
function crc16(str: string) {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1;
  }
  return (crc & 0xffff).toString(16).toUpperCase().padStart(4, "0");
}
const limpa = (s: string, max: number) =>
  s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Za-z0-9 ]/g, "").toUpperCase().slice(0, max);

export function pixPayload({ chave, nome, cidade, valor, txid }: { chave: string; nome: string; cidade: string; valor?: number; txid?: string }) {
  const mai = tlv("00", "br.gov.bcb.pix") + tlv("01", chave.trim());
  let p =
    tlv("00", "01") +
    tlv("26", mai) +
    tlv("52", "0000") +
    tlv("53", "986") +
    (valor && valor > 0 ? tlv("54", valor.toFixed(2)) : "") +
    tlv("58", "BR") +
    tlv("59", limpa(nome || "LOJA", 25)) +
    tlv("60", limpa(cidade || "BRASIL", 15)) +
    tlv("62", tlv("05", (txid || "***").replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***"));
  p += "6304";
  return p + crc16(p);
}
