/* ==========================================================================
   ProjectVault - Fikir Detay ve AI Önerisi Sayfası (idea-detail.html)
   ========================================================================== */

(function (global) {
  'use strict';

  const PV = (global.PV = global.PV || {});
  let ctx = null;
  let currentIdea = null;

  async function initIdeaDetailPage() {
    ctx = await PV.sb.initAppShell('ideas', 'Fikir & AI Analizi');
    if (!ctx) return;

    const params = new URLSearchParams(global.location.search);
    const ideaId = params.get('id');
    if (!ideaId) {
      renderMissing('Geçerli bir fikir kimliği belirtilmedi.');
      return;
    }

    await loadIdea(ideaId);
  }

  function renderMissing(msg) {
    const root = document.getElementById('idea-detail-root');
    if (!root) return;
    root.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon"><i data-lucide="alert-triangle" width="26" height="26"></i></div>
        <h3>Fikir Bulunamadı</h3>
        <p>${PV.utils.escapeHtml(msg)}</p>
        <a href="ideas.html" class="btn btn-primary">Fikir Havuzuna Dön</a>
      </div>
    `;
    PV.utils.renderIcons();
  }

  async function loadIdea(ideaId) {
    const { data, error } = await ctx.sb
      .from('ideas')
      .select('*')
      .eq('id', ideaId)
      .eq('user_id', ctx.user.id)
      .single();

    if (error || !data) {
      renderMissing(error?.message || 'Bu fikir kaydına erişilemedi.');
      return;
    }

    currentIdea = data;
    renderIdeaDetail();
  }

  function renderIdeaDetail() {
    const root = document.getElementById('idea-detail-root');
    if (!root || !currentIdea) return;
    const idea = currentIdea;

    const linksHtml = (idea.related_links && idea.related_links.length)
      ? `<div class="mt-4">
          <div class="text-muted mb-2" style="font-size:0.78rem;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;">İlgili Bağlantılar</div>
          <div class="flex flex-wrap gap-2">
            ${idea.related_links.map((lnk) => `<a href="${PV.utils.escapeHtml(lnk)}" target="_blank" rel="noopener noreferrer" class="btn btn-secondary btn-sm"><i data-lucide="external-link" width="13" height="13"></i> ${PV.utils.escapeHtml(lnk)}</a>`).join('')}
          </div>
        </div>`
      : '';

    const aiSectionHtml = idea.ai_suggestions
      ? `
        <section class="idea-ai-panel">
          <div class="card-header" style="margin-bottom:1.15rem;flex-wrap:wrap;">
            <span class="card-title" style="font-size:1.1rem;">
              <i data-lucide="sparkles" width="20" height="20" class="text-cyan"></i>
              AI Teknik Analiz ve MVP Yol Haritası
            </span>
            <button type="button" class="btn btn-secondary btn-sm" id="idea-detail-refresh-ai">
              <i data-lucide="refresh-cw" width="14" height="14"></i> AI Önerisini Yenile
            </button>
          </div>
          <div class="pv-markdown">${PV.utils.renderMarkdown(idea.ai_suggestions)}</div>
        </section>
      `
      : `
        <section class="idea-ai-panel">
          <div class="empty-state" style="padding:2.25rem 1rem;">
            <div class="empty-state-icon"><i data-lucide="sparkles" width="28" height="28"></i></div>
            <h3>Henüz AI Önerisi Oluşturulmadı</h3>
            <p>Bu fikir için önerilen teknoloji yığınını, teknik riskleri ve ilk 3 somut MVP adımını oluşturmak için aşağıdaki butona tıklayın.</p>
            <button type="button" class="btn btn-memory" id="idea-detail-refresh-ai">
              <i data-lucide="sparkles" width="16" height="16"></i> AI Teknik Yol Haritası Oluştur
            </button>
          </div>
        </section>
      `;

    root.innerHTML = `
      <section class="idea-detail-hero">
        <div class="flex items-center justify-between gap-3 flex-wrap mb-3">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="badge badge-cyan">${PV.utils.escapeHtml(idea.category)}</span>
            <span class="badge ${PV.utils.getPriorityBadgeClass(idea.priority)}">${PV.utils.escapeHtml(idea.priority)} Öncelik</span>
            <span class="badge badge-neutral">Zorluk: ${PV.utils.escapeHtml(idea.estimated_difficulty)}</span>
            ${idea.is_converted ? '<span class="badge badge-success">Projeye Dönüştürüldü</span>' : ''}
          </div>
          <span class="text-muted" style="font-size:0.8rem;">Oluşturulma: ${PV.utils.formatDate(idea.created_at)}</span>
        </div>

        <h1 style="font-size:1.55rem;font-weight:800;margin-bottom:0.65rem;">${PV.utils.escapeHtml(idea.title)}</h1>
        <p class="text-secondary" style="font-size:0.95rem;line-height:1.65;white-space:pre-wrap;">${PV.utils.escapeHtml(idea.description || 'Açıklama girilmemiş.')}</p>

        ${(idea.tags && idea.tags.length) ? `<div class="chip-list mt-4">${idea.tags.map((t) => `<span class="tech-chip">#${PV.utils.escapeHtml(t)}</span>`).join('')}</div>` : ''}
        ${linksHtml}

        <div class="flex items-center gap-2 flex-wrap mt-5" style="padding-top:1rem;border-top:1px solid var(--border-color);">
          ${idea.is_converted && idea.converted_project_id
            ? `<a href="project-detail.html?id=${encodeURIComponent(idea.converted_project_id)}" class="btn btn-primary btn-sm"><i data-lucide="folder-open" width="15" height="15"></i> Projeye Git</a>`
            : `<button type="button" class="btn btn-primary btn-sm" id="idea-detail-convert-btn"><i data-lucide="rocket" width="15" height="15"></i> Projeye Dönüştür</button>`
          }
          <button type="button" class="btn btn-memory btn-sm" id="idea-detail-top-ai-btn">
            <i data-lucide="sparkles" width="15" height="15"></i> ${idea.ai_suggestions ? 'AI Analizini Yenile' : 'AI ile Analiz Et'}
          </button>
        </div>
      </section>

      ${aiSectionHtml}
    `;

    document.getElementById('idea-detail-refresh-ai')?.addEventListener('click', runIdeaAi);
    document.getElementById('idea-detail-top-ai-btn')?.addEventListener('click', runIdeaAi);
    document.getElementById('idea-detail-convert-btn')?.addEventListener('click', convertCurrentIdea);
    PV.utils.renderIcons();
  }

  async function runIdeaAi() {
    if (!currentIdea) return;
    const btns = [
      document.getElementById('idea-detail-refresh-ai'),
      document.getElementById('idea-detail-top-ai-btn')
    ].filter(Boolean);
    btns.forEach((b) => { b.disabled = true; });

    PV.sb.showToast('AI fikir analizi hazırlanıyor...', 'info');
    try {
      const { data: sess } = await ctx.sb.auth.getSession();
      const res = await fetch('/.netlify/functions/ai-summary', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${sess?.session?.access_token}`
        },
        body: JSON.stringify({ mode: 'idea_expand', ideaId: currentIdea.id })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || data.error || 'AI servisi şu anda kullanılamıyor.');

      const { error: updErr } = await ctx.sb
        .from('ideas')
        .update({ ai_suggestions: data.content })
        .eq('id', currentIdea.id)
        .eq('user_id', ctx.user.id);
      if (updErr) throw updErr;

      currentIdea.ai_suggestions = data.content;
      PV.sb.showToast('AI önerisi güncellendi.', 'success');
      renderIdeaDetail();
    } catch (err) {
      PV.sb.showToast(err.message, 'warning');
      btns.forEach((b) => { b.disabled = false; });
    }
  }

  async function convertCurrentIdea() {
    const idea = currentIdea;
    if (!idea) return;

    const ok = await PV.sb.confirmDialog({
      title: 'Fikri Projeye Dönüştür',
      message: `"${idea.title}" fikri açıklaması, kategorisi, etiketleri ve AI önerileri korunarak yeni bir projeye dönüştürülecek. Onaylıyor musunuz?`,
      confirmText: 'Evet, Projeye Dönüştür',
      danger: false
    });
    if (!ok) return;

    try {
      const { data: newProj, error: projErr } = await ctx.sb
        .from('projects')
        .insert({
          user_id: ctx.user.id,
          title: idea.title,
          short_description: (idea.description || '').slice(0, 260),
          purpose: idea.description || '',
          origin_idea: idea.description || '',
          motivation: `Fikir Havuzundan dönüştürüldü (Tahmini Zorluk: ${idea.estimated_difficulty}).${idea.ai_suggestions ? '\n\nAI Teknik Önerileri:\n' + idea.ai_suggestions : ''}`,
          category: idea.category,
          priority: idea.priority,
          status: 'Planlanıyor',
          tags: idea.tags || [],
          start_date: PV.utils.getIstanbulDateString(),
          last_worked_at: new Date().toISOString()
        })
        .select()
        .single();

      if (projErr) throw projErr;

      if ((idea.related_links && idea.related_links.length) || idea.ai_suggestions) {
        await ctx.sb.from('technical_notes').insert({
          user_id: ctx.user.id,
          project_id: newProj.id,
          title: 'Fikir Havuzu Referansları ve Bağlantılar',
          note_type: 'Araştırma',
          content: [
            idea.description ? `Fikir Açıklaması:\n${idea.description}` : '',
            idea.related_links?.length ? `İlgili Bağlantılar:\n${idea.related_links.join('\n')}` : '',
            idea.ai_suggestions ? `AI Önerileri:\n${idea.ai_suggestions}` : ''
          ].filter(Boolean).join('\n\n'),
          tags: idea.tags || []
        });
      }

      const { error: ideaErr } = await ctx.sb
        .from('ideas')
        .update({ is_converted: true, converted_project_id: newProj.id })
        .eq('id', idea.id)
        .eq('user_id', ctx.user.id);

      if (ideaErr) throw ideaErr;

      currentIdea.is_converted = true;
      currentIdea.converted_project_id = newProj.id;
      PV.sb.showToast('Fikir başarıyla projeye dönüştürüldü!', 'success');
      renderIdeaDetail();
    } catch (err) {
      PV.sb.showToast(`Dönüştürme hatası: ${err.message}`, 'error');
    }
  }

  PV.ideaDetail = { initIdeaDetailPage };
})(window);
