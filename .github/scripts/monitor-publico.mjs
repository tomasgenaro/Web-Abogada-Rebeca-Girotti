import http from 'node:http';
import https from 'node:https';
import { setTimeout as delay } from 'node:timers/promises';

const domain = 'abogadarebecagirotti.com.ar';
const homepage = `https://www.${domain}/`;
const day = 86_400_000;

function checkAddress(address) {
  const secure = address.startsWith('https:');
  const client = secure ? https : http;
  return new Promise((resolve, reject) => {
    const request = client.get(address, {
      agent: false,
      signal: AbortSignal.timeout(15_000),
      headers: { 'User-Agent': 'Monitor-Web-Abogada-Rebeca-Girotti/1.0' },
    }, async (response) => {
      try {
        if (secure) {
          const certificate = response.socket.getPeerCertificate();
          const expiry = Date.parse(certificate.valid_to);
          const remaining = expiry - Date.now();
          if (!Number.isFinite(expiry) || remaining < 14 * day) {
            throw new Error(`Certificado con menos de 14 días de vigencia o fecha inválida: ${certificate.valid_to}`);
          }
          console.log(`${address} — certificado válido hasta ${certificate.valid_to}`);
        }

        if (address === homepage) {
          if (response.statusCode !== 200) throw new Error(`HTTP ${response.statusCode}`);
          let body = '';
          response.setEncoding('utf8');
          for await (const chunk of response) body += chunk;
          if (!/<title>[^<]*Rebeca Girotti[^<]*<\/title>/i.test(body)) {
            throw new Error('La respuesta no contiene el título de la portada');
          }
        } else if (![301, 308].includes(response.statusCode) || response.headers.location !== homepage) {
          throw new Error(`Redirección inesperada: HTTP ${response.statusCode}, destino ${response.headers.location}`);
        }
        console.log(`${address} — HTTP ${response.statusCode} correcto`);
        resolve();
      } catch (error) {
        reject(error);
      } finally {
        response.destroy();
      }
    });
    request.on('error', reject);
  });
}

for (const address of [homepage, `https://${domain}/`, `http://${domain}/`, `http://www.${domain}/`]) {
  try {
    await checkAddress(address);
  } catch (firstError) {
    console.warn(`${address} — ${firstError.message}. Reintento en 5 segundos.`);
    await delay(5000);
    try {
      await checkAddress(address);
    } catch (error) {
      console.error(`${address} — ${error.message}`);
      process.exitCode = 1;
    }
  }
}
