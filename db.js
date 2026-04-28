// ═══════════════════════════════════════════════════
//  CONSTANTES GLOBALES
// ═══════════════════════════════════════════════════
window.RANKS = [
  { value: 0, label: 'Tester',             color: '#9e9e9e' },
  { value: 1, label: 'Miembro Verificado', color: '#64b5f6' },
  { value: 2, label: 'Sub-Líder',          color: '#81c784' },
  { value: 3, label: 'Líder',              color: '#ffb74d' },
  { value: 4, label: 'Adm',               color: '#f06292' },
  { value: 5, label: 'Responsable',        color: '#ce93d8' },
];
window.DEPTS = ['AZA', 'AZD'];

// ═══════════════════════════════════════════════════
//  DB — cada dato se guarda en su propia clave
//  Estructura de claves:
//    member:{id}          → datos del miembro
//    members_index        → array de IDs
//    rating:{week}:{day}:{memberId} → calificación individual
//    week_current         → clave de semana activa
//    history_index        → array de semanas archivadas
//    history:{weekKey}    → datos archivados de esa semana
// ═══════════════════════════════════════════════════
const DB = {

  // ── ÍNDICE DE MIEMBROS ────────────────────────────
  _getMemberIndex() {
    return JSON.parse(localStorage.getItem('members_index') || '[]');
  },
  _saveMemberIndex(ids) {
    localStorage.setItem('members_index', JSON.stringify(ids));
  },

  // ── MIEMBRO INDIVIDUAL ────────────────────────────
  getMember(id) {
    const raw = localStorage.getItem('member:' + id);
    return raw ? JSON.parse(raw) : null;
  },
  _saveMember(member) {
    localStorage.setItem('member:' + member.id, JSON.stringify(member));
  },

  getMembers() {
    return this._getMemberIndex()
      .map(id => this.getMember(id))
      .filter(Boolean);
  },

  addMember({ name, rank, dept, ic }) {
    const id = Date.now();
    const member = { id, name, rank, dept, ic, createdAt: new Date().toISOString() };
    this._saveMember(member);
    const idx = this._getMemberIndex();
    idx.push(id);
    this._saveMemberIndex(idx);
    return id;
  },

  updateMember(id, data) {
    const member = this.getMember(id);
    if (!member) return;
    Object.assign(member, data);
    this._saveMember(member);
  },

  removeMember(id) {
    // Eliminar datos del miembro
    localStorage.removeItem('member:' + id);
    // Quitar del índice
    this._saveMemberIndex(this._getMemberIndex().filter(x => x !== id));
    // NO eliminamos sus calificaciones históricas — quedan archivadas
  },

  // ── SEMANA ────────────────────────────────────────
  getCurrentWeekKey() {
    // Usar zona horaria de España (Europe/Madrid) de forma más precisa
    const now = new Date();
    const formatter = new Intl.DateTimeFormat('es-ES', {
      timeZone: 'Europe/Madrid',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      weekday: 'long'
    });
    
    const parts = formatter.formatToParts(now);
    const year = parts.find(p => p.type === 'year').value;
    const month = parts.find(p => p.type === 'month').value;
    const day = parts.find(p => p.type === 'day').value;
    
    const spainDate = new Date(`${year}-${month}-${day}`);
    const dayOfWeek = spainDate.getDay();
    const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    const monday = new Date(spainDate);
    monday.setDate(spainDate.getDate() + diff);
    
    const y = monday.getFullYear();
    const m = String(monday.getMonth() + 1).padStart(2, '0');
    const d = String(monday.getDate()).padStart(2, '0');
    
    return `${y}-${m}-${d}`;
  },

  getCurrentDayOfWeek() {
    // Devuelve el día de la semana en España (0=Lunes, 6=Domingo)
    const formatter = new Intl.DateTimeFormat('es-ES', {
      timeZone: 'Europe/Madrid',
      weekday: 'long'
    });
    
    const dayName = formatter.format(new Date());
    const days = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
    return days.indexOf(dayName.toLowerCase());
  },

  getSpainDate() {
    // Obtener fecha actual en España
    const formatter = new Intl.DateTimeFormat('es-ES', {
      timeZone: 'Europe/Madrid',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    return formatter.format(new Date());
  },

  // ── CALIFICACIÓN INDIVIDUAL ───────────────────────
  //  clave: rating:{weekKey}:{dayIndex}:{memberId}
  _ratingKey(week, day, memberId) {
    return `rating:${week}:${day}:${memberId}`;
  },

  setRating(dayIndex, memberId, score, note, ok) {
    const week = this.getCurrentWeekKey();
    const key  = this._ratingKey(week, dayIndex, memberId);
    localStorage.setItem(key, JSON.stringify({ score, note, ok, ts: Date.now() }));
    // Registrar la clave en el índice de la semana
    this._registerRatingKey(week, key);
  },

  getRating(dayIndex, memberId, weekKey) {
    const week = weekKey || this.getCurrentWeekKey();
    const raw  = localStorage.getItem(this._ratingKey(week, dayIndex, memberId));
    return raw ? JSON.parse(raw) : null;
  },

  // Índice de claves de calificación por semana
  _getRatingIndex(week) {
    return JSON.parse(localStorage.getItem('rating_index:' + week) || '[]');
  },
  _registerRatingKey(week, key) {
    const idx = this._getRatingIndex(week);
    if (!idx.includes(key)) {
      idx.push(key);
      localStorage.setItem('rating_index:' + week, JSON.stringify(idx));
    }
  },

  // Devuelve { dayIndex: { memberId: {score,note,ok} } } para la semana actual
  getWeekRatings(weekKey) {
    const week    = weekKey || this.getCurrentWeekKey();
    const keys    = this._getRatingIndex(week);
    const result  = {};
    keys.forEach(k => {
      // formato: rating:{week}:{day}:{memberId}
      const parts = k.split(':');
      const day   = parts[2];
      const mid   = parts[3];
      const raw   = localStorage.getItem(k);
      if (!raw) return;
      if (!result[day]) result[day] = {};
      result[day][mid] = JSON.parse(raw);
    });
    return result;
  },

  // ── RESET / ARCHIVO SEMANAL ───────────────────────
  checkAndResetWeek() {
    const stored = localStorage.getItem('week_current');
    const week   = this.getCurrentWeekKey();
    const dayOfWeek = this.getCurrentDayOfWeek();
    
    if (stored && stored !== week) {
      // Archivar semana anterior
      const histIdx = JSON.parse(localStorage.getItem('history_index') || '[]');
      if (!histIdx.includes(stored)) {
        histIdx.push(stored);
        localStorage.setItem('history_index', JSON.stringify(histIdx));
        // Guardar snapshot de miembros de esa semana
        const weekData = {
          members: this.getMembers(),
          ratings: this.getWeekRatings(stored)
        };
        localStorage.setItem('history:' + stored, JSON.stringify(weekData));
        
        // Enviar al webhook de Discord si es domingo
        if (dayOfWeek === 6) {
          this.sendWeeklyReportToDiscord(stored, weekData);
        }
      }
    }
    localStorage.setItem('week_current', week);
  },

  // Archivar semana actual manualmente (cuando se completa el domingo)
  archiveCurrentWeek() {
    const week = this.getCurrentWeekKey();
    const histIdx = JSON.parse(localStorage.getItem('history_index') || '[]');
    
    if (!histIdx.includes(week)) {
      histIdx.push(week);
      localStorage.setItem('history_index', JSON.stringify(histIdx));
      
      // Guardar snapshot
      const weekData = {
        members: this.getMembers(),
        ratings: this.getWeekRatings(week)
      };
      localStorage.setItem('history:' + week, JSON.stringify(weekData));
    }
    
    // Limpiar calificaciones de la semana actual para empezar nueva
    const ratingKeys = this._getRatingIndex(week);
    ratingKeys.forEach(key => localStorage.removeItem(key));
    localStorage.removeItem('rating_index:' + week);
    
    // Actualizar semana actual (forzar nueva semana)
    const nextWeek = this.getNextWeekKey();
    localStorage.setItem('week_current', nextWeek);
  },

  // Obtener la clave de la próxima semana
  getNextWeekKey() {
    const formatter = new Intl.DateTimeFormat('es-ES', {
      timeZone: 'Europe/Madrid',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    
    const parts = formatter.formatToParts(new Date());
    const year = parts.find(p => p.type === 'year').value;
    const month = parts.find(p => p.type === 'month').value;
    const day = parts.find(p => p.type === 'day').value;
    
    const today = new Date(`${year}-${month}-${day}`);
    const dayOfWeek = today.getDay();
    const diff = dayOfWeek === 0 ? 1 : 8 - dayOfWeek; // Días hasta el próximo lunes
    const nextMonday = new Date(today);
    nextMonday.setDate(today.getDate() + diff);
    
    const y = nextMonday.getFullYear();
    const m = String(nextMonday.getMonth() + 1).padStart(2, '0');
    const d = String(nextMonday.getDate()).padStart(2, '0');
    
    return `${y}-${m}-${d}`;
  },

  // ── ENVÍO A DISCORD WEBHOOK ───────────────────────
  async sendWeeklyReportToDiscord(weekKey, weekData) {
    const webhookURL = 'https://discordapp.com/api/webhooks/1498440706899837018/sXsMwSUAPw9viUpLKgjbg5sJD0FXPO57OifgtykfQDnHrrDzbZ6fy0LU9ITXMMcVotoG';
    
    try {
      // Calcular estadísticas
      let totalScore = 0, totalEntries = 0;
      const memberStats = [];
      
      weekData.members.forEach(m => {
        const scores = [];
        for (let d = 0; d < 7; d++) {
          const dayRatings = weekData.ratings[d] || {};
          const rating = dayRatings[m.id];
          if (rating && rating.score) {
            scores.push(rating.score);
            totalScore += rating.score;
            totalEntries++;
          }
        }
        
        const avg = scores.length > 0 ? (scores.reduce((a,b) => a+b, 0) / scores.length).toFixed(1) : 'N/A';
        const rank = window.RANKS ? (window.RANKS[m.rank] || window.RANKS[0]).label : 'N/A';
        
        memberStats.push({
          name: m.name,
          rank: rank,
          dept: m.dept || 'N/A',
          average: avg,
          daysEvaluated: scores.length
        });
      });
      
      const globalAvg = totalEntries > 0 ? (totalScore / totalEntries).toFixed(1) : 'N/A';
      
      // Ordenar por promedio (mayor a menor)
      memberStats.sort((a, b) => parseFloat(b.average) - parseFloat(a.average));
      
      // Crear mensaje para Discord
      const embed = {
        title: `📊 Reporte Semanal - ${weekKey}`,
        description: `Resumen de la semana del ${weekKey}`,
        color: 0x7c6af7, // Color morado/neon
        fields: [
          {
            name: '📈 Estadísticas Globales',
            value: `**Media Global:** ${globalAvg}/10\n**Total Miembros:** ${weekData.members.length}\n**Total Evaluaciones:** ${totalEntries}`,
            inline: false
          }
        ],
        timestamp: new Date().toISOString(),
        footer: {
          text: 'Panel de Seguimiento AZ'
        }
      };
      
      // Añadir top 5 miembros
      if (memberStats.length > 0) {
        const top5 = memberStats.slice(0, 5);
        const topText = top5.map((m, i) => {
          const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i+1}.`;
          return `${medal} **${m.name}** (${m.rank}) - ${m.average}/10`;
        }).join('\n');
        
        embed.fields.push({
          name: '🏆 Top Miembros',
          value: topText,
          inline: false
        });
      }
      
      // Añadir desglose por departamento
      const azaMembers = memberStats.filter(m => m.dept === 'AZA');
      const azdMembers = memberStats.filter(m => m.dept === 'AZD');
      
      if (azaMembers.length > 0) {
        const azaAvg = (azaMembers.reduce((sum, m) => sum + parseFloat(m.average || 0), 0) / azaMembers.length).toFixed(1);
        embed.fields.push({
          name: '🔵 AZA',
          value: `**Miembros:** ${azaMembers.length}\n**Media:** ${azaAvg}/10`,
          inline: true
        });
      }
      
      if (azdMembers.length > 0) {
        const azdAvg = (azdMembers.reduce((sum, m) => sum + parseFloat(m.average || 0), 0) / azdMembers.length).toFixed(1);
        embed.fields.push({
          name: '🔴 AZD',
          value: `**Miembros:** ${azdMembers.length}\n**Media:** ${azdAvg}/10`,
          inline: true
        });
      }
      
      // Enviar al webhook
      const response = await fetch(webhookURL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          username: 'Panel de Seguimiento',
          avatar_url: 'https://cdn.discordapp.com/emojis/1234567890.png', // Opcional
          embeds: [embed]
        })
      });
      
      if (response.ok) {
        console.log('✅ Reporte semanal enviado a Discord');
        localStorage.setItem('last_discord_report', weekKey);
      } else {
        console.error('❌ Error al enviar reporte a Discord:', response.status);
      }
    } catch (error) {
      console.error('❌ Error al enviar reporte a Discord:', error);
    }
  },

  // ── HISTORIAL ─────────────────────────────────────
  getHistory() {
    const idx = JSON.parse(localStorage.getItem('history_index') || '[]');
    return idx.map(w => {
      const raw = localStorage.getItem('history:' + w);
      return raw ? { week: w, ...JSON.parse(raw) } : null;
    }).filter(Boolean).reverse();
  },

  // ── EXPORT / BACKUP ───────────────────────────────
  exportAll() {
    const data = {};
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      data[k] = localStorage.getItem(k);
    }
    return JSON.stringify(data, null, 2);
  },

  importAll(jsonStr) {
    try {
      const data = JSON.parse(jsonStr);
      Object.keys(data).forEach(k => localStorage.setItem(k, data[k]));
      return true;
    } catch { return false; }
  }
};
