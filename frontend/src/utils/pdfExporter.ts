import { ExamResult } from '../types';
import { getQuestionPastExams } from './pastExams';

function escapeHtml(str: string | undefined | null): string {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildExamPaperHtml(result: ExamResult, candidateName?: string, forDownload: boolean = false): string {
  const safeTitle = escapeHtml(result.examTitle || 'IT Prep BD Exam Solution');
  const safeCandidate = escapeHtml(candidateName || 'Candidate');
  const safeDate = escapeHtml(result.date || new Date().toLocaleDateString());
  const minutesTaken = Math.floor(result.timeTakenSeconds / 60);
  const secondsTaken = result.timeTakenSeconds % 60;

  let questionsHtml = '';
  const userAnswers = result.userAnswers || {};

  (result.questions || []).forEach((q, idx) => {
    if (!q) return;
    const userAns = userAnswers[q.id];
    const isAnswered = userAns !== undefined && userAns !== '';
    const isCorrect = isAnswered && userAns === q.correctAnswer;
    const isSkipped = !isAnswered;

    const pastExams = getQuestionPastExams(q);
    const pastExamsTag = pastExams.length > 0
      ? `<span class="q-past-tag">[${escapeHtml(pastExams[0])}]</span> `
      : '';

    let statusBadge = '';
    if (isCorrect) {
      statusBadge = '<span class="status-correct">✓ Correct</span>';
    } else if (isSkipped) {
      statusBadge = '<span class="status-skipped">○ Skipped</span>';
    } else {
      statusBadge = '<span class="status-wrong">✗ Wrong</span>';
    }

    const optionsHtml = q.options.map((opt, optIdx) => {
      const letter = String.fromCharCode(65 + optIdx);
      const isOptionCorrect = opt === q.correctAnswer;
      const isUserPick = opt === userAns;

      let cls = 'opt-box';
      let tag = '';
      if (isOptionCorrect && isUserPick) {
        cls += ' opt-correct-picked';
        tag = '<span class="tag-label">✓ Correct &amp; Your Pick</span>';
      } else if (isOptionCorrect) {
        cls += ' opt-correct';
        tag = '<span class="tag-label">✓ Correct</span>';
      } else if (isUserPick) {
        cls += ' opt-wrong-picked';
        tag = '<span class="tag-label">✗ Your Pick</span>';
      }

      return `<div class="${cls}"><b>(${letter})</b> <span>${escapeHtml(opt)}</span>${tag}</div>`;
    }).join('');

    const explanationHtml = q.explanation
      ? `<div class="q-exp"><b>Explanation:</b> ${escapeHtml(q.explanation)}</div>`
      : '';

    questionsHtml += `
      <div class="q-item">
        <div class="q-meta">
          <span class="q-num">Q${idx + 1}.</span>
          <span class="q-subj">${escapeHtml(q.subject)}</span>
          ${pastExamsTag}
          ${statusBadge}
        </div>
        <div class="q-stem">${escapeHtml(q.question)}</div>
        <div class="q-opts">${optionsHtml}</div>
        ${explanationHtml}
      </div>
    `;
  });

  const proctorBanner = result.proctorViolation
    ? `<div class="proctor-alert">⚠️ <b>Proctor Notice:</b> ${escapeHtml(result.proctorViolationReason || 'Tab switch detected during live proctored exam. Auto-submitted.')}</div>`
    : '';

  const docTitle = forDownload
    ? `${safeTitle} - Solution Paper (15 Questions Per Page).pdf`
    : `${safeTitle} - Question & Solution Paper (15 Questions Per Page)`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${docTitle}</title>
  <style>
    @page {
      size: A4 portrait;
      margin: 6mm 6mm 6mm 6mm;
    }
    * {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Noto Sans Bengali", sans-serif;
      color: #0f172a;
      background: #ffffff;
      margin: 0;
      padding: 0;
      line-height: 1.2;
      font-size: 8px;
    }
    .paper-container {
      width: 100%;
      max-width: 100%;
      margin: 0 auto;
      background: #ffffff;
      padding: 2px 4px;
    }

    /* COMPACT ASSESSMENT HEADER (Under 38px) */
    .exam-header {
      border-bottom: 1.5px solid #0284c7;
      padding-bottom: 3px;
      margin-bottom: 5px;
    }
    .header-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .app-brand {
      font-size: 7.5px;
      font-weight: 800;
      color: #0284c7;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }
    .exam-title {
      font-size: 12px;
      font-weight: 900;
      color: #0f172a;
      margin: 1px 0;
      line-height: 1.15;
    }
    .exam-candidate {
      font-size: 8px;
      color: #475569;
    }
    .score-summary-bar {
      display: flex;
      align-items: center;
      gap: 8px;
      background: #f1f5f9;
      padding: 2px 6px;
      border-radius: 3px;
      font-size: 8px;
      font-weight: 700;
      margin-top: 3px;
    }
    .score-summary-bar span b {
      color: #0f172a;
      font-family: monospace;
      font-size: 9px;
    }

    .proctor-alert {
      background: #fef2f2;
      border: 1px solid #f87171;
      padding: 2px 5px;
      border-radius: 3px;
      font-size: 7.5px;
      color: #991b1b;
      margin-bottom: 4px;
    }

    /* NATIVE CSS MULTI-COLUMN LAYOUT: PACKS ~15 QUESTIONS PER A4 PAGE */
    .questions-container {
      column-count: 2;
      column-gap: 8px;
      column-fill: auto;
      width: 100%;
    }
    .q-item {
      break-inside: avoid !important;
      page-break-inside: avoid !important;
      -webkit-column-break-inside: avoid !important;
      margin-bottom: 4px;
      padding: 3px 5px;
      border: 1px solid #cbd5e1;
      border-radius: 3px;
      background: #ffffff;
      font-size: 8px;
      line-height: 1.2;
      display: inline-block;
      width: 100%;
      box-sizing: border-box;
    }
    .q-meta {
      display: flex;
      align-items: center;
      gap: 3.5px;
      font-size: 7.5px;
      color: #64748b;
      margin-bottom: 1.5px;
      font-weight: 700;
    }
    .q-num {
      color: #0284c7;
      font-weight: 900;
      font-size: 8.5px;
    }
    .q-subj {
      color: #334155;
    }
    .q-past-tag {
      color: #b45309;
      background: #fef3c7;
      padding: 0.5px 2.5px;
      border-radius: 2px;
      font-size: 7px;
    }
    .status-correct {
      color: #047857;
      background: #d1fae5;
      padding: 0.5px 2.5px;
      border-radius: 2px;
      margin-left: auto;
      font-size: 7px;
    }
    .status-wrong {
      color: #b91c1c;
      background: #fee2e2;
      padding: 0.5px 2.5px;
      border-radius: 2px;
      margin-left: auto;
      font-size: 7px;
    }
    .status-skipped {
      color: #64748b;
      background: #f1f5f9;
      padding: 0.5px 2.5px;
      border-radius: 2px;
      margin-left: auto;
      font-size: 7px;
    }

    .q-stem {
      font-weight: 700;
      color: #0f172a;
      margin-bottom: 2px;
      font-size: 8px;
      line-height: 1.22;
    }
    .q-opts {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 2px 3px;
      margin-bottom: 1.5px;
    }
    .opt-box {
      padding: 1.5px 3.5px;
      border: 1px solid #e2e8f0;
      border-radius: 2px;
      background: #fafafa;
      font-size: 7.5px;
      display: flex;
      align-items: center;
      gap: 2px;
      line-height: 1.15;
    }
    .opt-correct-picked {
      background: #ecfdf5 !important;
      border-color: #10b981 !important;
      color: #065f46 !important;
      font-weight: 700;
    }
    .opt-correct {
      background: #f0fdf4 !important;
      border-color: #22c55e !important;
      color: #166534 !important;
      font-weight: 700;
    }
    .opt-wrong-picked {
      background: #fef2f2 !important;
      border-color: #ef4444 !important;
      color: #991b1b !important;
      font-weight: 700;
    }
    .tag-label {
      margin-left: auto;
      font-size: 6.5px;
      font-weight: 800;
      text-transform: uppercase;
    }

    .q-exp {
      background: #f0f9ff;
      border-left: 1.5px solid #0284c7;
      padding: 1.5px 4px;
      border-radius: 2px;
      font-size: 7px;
      color: #075985;
      line-height: 1.2;
      margin-top: 1.5px;
    }
    .q-exp b {
      color: #0369a1;
    }

    @media print {
      body {
        background: #ffffff !important;
        padding: 0 !important;
        margin: 0 !important;
      }
      .paper-container {
        border: none !important;
        padding: 0 !important;
        max-width: 100% !important;
      }
      .questions-container {
        column-count: 2 !important;
        column-gap: 8px !important;
        column-fill: auto !important;
        width: 100% !important;
      }
      .q-item {
        break-inside: avoid !important;
        page-break-inside: avoid !important;
        -webkit-column-break-inside: avoid !important;
        border: 1px solid #94a3b8 !important;
        margin-bottom: 3.5px !important;
        padding: 2.5px 4px !important;
      }
    }
  </style>
</head>
<body>
  <div class="paper-container">
    <div class="exam-header">
      <div class="header-top">
        <div>
          <div class="app-brand">IT PREP BD &nbsp;|&nbsp; OFFICIAL EXAM ASSESSMENT &amp; SOLUTION SHEET</div>
          <div class="exam-title">${safeTitle}</div>
          <div class="exam-candidate">Candidate: <strong>${safeCandidate}</strong> &nbsp;·&nbsp; Date: ${safeDate} &nbsp;·&nbsp; Time: ${minutesTaken}m ${secondsTaken}s</div>
        </div>
        <div style="text-align: right;">
          <div style="font-size: 13px; font-weight: 900; color: #047857; font-family: monospace;">Score: ${result.score} / ${result.totalQuestions}</div>
          <div style="font-size: 8px; font-weight: 700; color: #059669;">Accuracy: ${result.accuracy}% &nbsp;(${result.percentage}%)</div>
        </div>
      </div>

      <div class="score-summary-bar">
        <span>Total: <b>${result.totalQuestions}</b></span>
        <span style="color: #047857;">Correct: <b>${result.correctCount}</b></span>
        <span style="color: #b91c1c;">Wrong: <b>${result.wrongCount}</b></span>
        <span style="color: #475569;">Skipped: <b>${result.skippedCount}</b></span>
        <span style="margin-left: auto; color: #0284c7;">Layout: 15 Questions / Page (Compact Standard)</span>
      </div>
    </div>

    ${proctorBanner}

    <div class="questions-container">
      ${questionsHtml}
    </div>

    <div style="margin-top: 6px; padding-top: 3px; border-top: 1px solid #e2e8f0; font-size: 7px; color: #94a3b8; text-align: center;">
      IT Prep BD Bangladesh IT Job Preparation Engine &nbsp;·&nbsp; Comprehensive Question &amp; Solution Archive
    </div>
  </div>
</body>
</html>`;
}

/**
 * Print question paper with ~15 questions per page
 */
export function printExamResult(result: ExamResult, candidateName?: string): void {
  const htmlContent = buildExamPaperHtml(result, candidateName, false);

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.left = '-9999px';
  iframe.style.top = '-9999px';
  iframe.style.width = '210mm'; // Standard A4 width
  iframe.style.height = '297mm'; // Standard A4 height
  iframe.style.border = 'none';
  iframe.style.zIndex = '-1';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document || iframe.contentDocument;
  if (doc) {
    doc.open();
    doc.write(htmlContent);
    doc.close();

    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (printErr) {
        console.warn('Print iframe error:', printErr);
      }
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 4000);
    }, 400);
  }
}

/**
 * Download question paper as PDF with ~15 questions per page.
 * Triggers PDF print dialog with predefined PDF document title, and downloads backup html document.
 */
export function downloadExamPdf(result: ExamResult, candidateName?: string): void {
  const safeFilename = (result.examTitle || 'IT_Prep_BD_Exam_Solution')
    .replace(/[^a-zA-Z0-9_\-\u0980-\u09FF]/g, '_')
    .slice(0, 50);

  const htmlContent = buildExamPaperHtml(result, candidateName, true);

  // 1. Trigger the native print/save-as-pdf dialog with pre-filled title
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.left = '-9999px';
  iframe.style.top = '-9999px';
  iframe.style.width = '210mm';
  iframe.style.height = '297mm';
  iframe.style.border = 'none';
  iframe.style.zIndex = '-1';
  document.body.appendChild(iframe);

  const doc = iframe.contentWindow?.document || iframe.contentDocument;
  if (doc) {
    doc.open();
    doc.write(htmlContent);
    doc.close();

    setTimeout(() => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } catch (printErr) {
        console.warn('PDF Print iframe error:', printErr);
      }
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 4000);
    }, 400);
  }

  // 2. Also trigger a direct downloadable file so the candidate has an immediate saved copy
  try {
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safeFilename}_15_Questions_Per_Page.html`;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 2000);
  } catch (err) {
    console.debug('Direct file download fallback notice:', err);
  }
}

/**
 * Backward compatibility alias
 */
export const exportExamResultToPdf = printExamResult;
