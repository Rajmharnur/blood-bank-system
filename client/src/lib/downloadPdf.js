import { api } from '../api/client';

/**
 * Cross-browser PDF download helper (Chrome, Edge, Firefox, Safari, iOS/Android).
 * Delays revokeObjectURL because Safari & Firefox may cancel downloads if revoked synchronously.
 */
export async function downloadCertificatePdf(donationId, certificateCode = 'certificate') {
  const res = await api.get(`/certificates/${donationId}/pdf`, {
    responseType: 'blob',
  });
  const blob = new Blob([res.data], { type: 'application/pdf' });
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = `donation-certificate-${certificateCode}.pdf`;
  link.rel = 'noopener';
  link.target = '_blank';
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 10000);
}

/**
 * Opens a donation certificate PDF inline in a new browser tab for viewing/printing.
 */
export async function previewCertificatePdf(donationId) {
  const res = await api.get(`/certificates/${donationId}/pdf?inline=1`, {
    responseType: 'blob',
  });
  const blob = new Blob([res.data], { type: 'application/pdf' });
  const blobUrl = URL.createObjectURL(blob);
  const win = window.open(blobUrl, '_blank', 'noopener,noreferrer');
  if (!win) {
    // Fallback if popup blocker prevents opening a new tab
    const link = document.createElement('a');
    link.href = blobUrl;
    link.target = '_blank';
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
  }
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
}
