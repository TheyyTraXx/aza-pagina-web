// ═══════════════════════════════════════════════════
//  CONFIGURACIÓN DE LA API
// ═══════════════════════════════════════════════════

// IMPORTANTE: Cambia esta URL cuando despliegues en Render
const API_URL = window.location.origin + '/api';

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
//  FUNCIONES DE API
// ═══════════════════════════════════════════════════

async function apiGet(key) {
  try {
    const response = await fetch(`${API_URL}/data/${key}`);
    const result = await response.json();
    return result.value;
  } catch (error) {
    console.error('Error al obtener datos:', error);
    return null;
  }
}

async function apiSet(key, value) {
  try {
    const response = await fetch(`${API_URL}/data/${key}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value })
    });
    return await response.json();
  } catch (error) {
    console.error('Error al guardar datos:', error);
    return { success: false };
  }
}

async function apiDelete(key) {
  try {
    const response = await fetch(`${API_URL}/data/${key}`, {
      method: 'DELETE'
    });
    return await response.json();
  } catch (error) {
    console.error('Error al eliminar datos:', error);
    return { success: false };
  }
}

async function apiGetAll() {
  try {
    const response = await fetch(`${API_URL}/data`);
    const result = await response.json();
    return result.data || {};
  } catch (error) {
    console.error('Error al obtener todos los datos:', error);
    return {};
  }
}

async function apiSetMultiple(data) {
  try {
    const response = await fetch(`${API_URL}/data`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    return await response.json();
  } catch (error) {
    console.error('Error al guardar múltiples datos:', error);
    return { success: false };
  }
}

// ═══════════════════════════════════════════════════
//  DB — Base de datos en la nube
// ═══════════════════════════════════════════════════
const DB = {

  // ── ÍNDICE DE MIEMBROS ────────────────────────────
  async _getMemberIndex() {
    const index = await apiGet('members_index');
    return index ? JSON.parse(index) : [];
  },
  
  async _saveMemberIndex(ids) {
    await apiSet('members_index', JSON.stringify(ids));
  },

  // ── MIEMBRO INDIVIDUAL ────────────────────────────
  async getMember(id) {
    const raw = await apiGet('member:' + id);
    return raw ? JSON.parse(raw) : null;
  },
  
  async _saveMember(member) {
    await apiSet('member:' + member.id, JSON.stringify(member));
  },

  async getMembers() {
    const index = await this._getMemberIndex();
    const members = [];
    for (const id of index) {
      const member = await this.getMember(id);
      if (member) members.push(member);
    }
    return members;
  },

  async addMember({ name, rank, dept, ic }) {
    const id = Date.now();
    const member = { id, name, rank, dept, ic, createdAt: new Date().toISOString() };
    await this._saveMember(member);
    const idx = await this._getMemberIndex();
    idx.push(id);
    await this._saveMemberIndex(idx);
    return id;
  },

  async updateMember(id, data) {
    const member = await this.getMember(id);
    if (!member) return;
    Object.assign(member, data);
    await this._saveMember(member);
  },

  async removeMember(id) {
    await apiDelete('member:' + id);
    const index = await this._getMemberIndex();
    await this._saveMemberIndex(index.filter(x => x !== id));
  },

  // ── SEMANA ────────────────────────────────────────
  getCurrentWeekKey() {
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
    const formatter = new Intl.DateTimeFormat('es-ES', {
      timeZone: 'Europe/Madrid',
      weekday: 'long'
    });
    
    const dayName = formatter.format(new Date());
    const days = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
    return days.indexOf(dayName.toLowerCase());
  },

  getSpainDate() {
    const formatter = new Intl.DateTimeFormat('es-ES', {
      timeZone: 'Europe/Madrid',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    });
    return formatter.format(new Date());
  },

  // ── CALIFICACIÓN INDIVIDUAL ───────────────────────
  _ratingKey(week, day, memberId) {
    return `rating:${week}:${day}:${memberId}`;
  },

  async setRating(dayIndex, memberId, score, note, ok) {
    const week = this.getCurrentWeekKey();
    const key  = this._ratingKey(week, dayIndex, memberId);
    await apiSet(key, JSON.stringify({ score, note, ok, ts: Date.now() }));
    await this._registerRatingKey(week, key);
  },

  async getRating(dayIndex, memberId, weekKey) {
    const week = weekKey || this.getCurrentWeekKey();
    const raw  = await apiGet(this._ratingKey(week, dayIndex, memberId));
    return raw ? JSON.parse(raw) : null;
  },

  async _getRatingIndex(week) {
    const index = await apiGet('rating_index:' + week);
    return index ? JSON.parse(index) : [];
  },
  
  async _registerRatingKey(week, key) {
    const idx = await this._getRatingIndex(week);
    if (!idx.includes(key)) {
      idx.push(key);
      await apiSet('rating_index:' + week, JSON.stringify(idx));
    }
  },

  async getWeekRatings(weekKey) {
    const week    = weekKey || this.getCurrentWeekKey();
    const keys    = await this._getRatingIndex(week);
    const result  = {};
    
    for (const k of keys) {
      const parts = k.split(':');
      const day   = parts[2];
      const mid   = parts[3];
      const raw   = await apiGet(k);
      if (!raw) continue;
      if (!result[day]) result[day] = {};
      result[day][mid] = JSON.parse(raw);
    }
    return result;
  },

  // ── RESET / ARCHIVO SEMANAL ───────────────────────
  async checkAndResetWeek() {
    const stored = await apiGet('week_current');
    const week   = this.getCurrentWeekKey();
    const dayOfWeek = this.getCurrentDayOfWeek();
    
    if (stored && stored !== week) {
      const histIdx = await apiGet('history_index');
      const histArray = histIdx ? JSON.parse(histIdx) : [];
      
      if (!histArray.includes(stored)) {
        histArray.push(stored);
        await apiSet('history_index', JSON.stringify(histArray));
        
        const weekData = {
          members: await this.getMembers(),
          ratings: await this.getWeekRatings(stored)
        };
        await apiSet('history:' + stored, JSON.stringify(weekData));
        
        if (dayOfWeek === 6) {
          await this.sendWeeklyReportToDiscord(stored, weekData);
        }
      }
    }
    await apiSet('week_current', week);
  },

  async archiveCurrentWeek() {
    const week = this.getCurrentWeekKey();
    const histIdx = await apiGet('history_index');
    const histArray = histIdx ? JSON.parse(histIdx) : [];
    
    if (!histArray.includes(week)) {
      histArray.push(week);
      await apiSet('history_index', JSON.stringify(histArray));
      
      const weekData = {
        members: await this.getMembers(),
        ratings: await this.getWeekRatings(week)
      };
      await apiSet('history:' + week, JSON.stringify(weekData));
    }
    
    const ratingKeys = await this._getRatingIndex(week);
    for (const key of ratingKeys) {
      await apiDelete(key);
    }
    await apiDelete('rating_index:' + week);
    
    const nextWeek = this.getNextWeekKey();
    await apiSet('week_current', nextWeek);
  },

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
    const diff = dayOfWeek === 0 ? 1 : 8 - dayOfWeek;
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
      memberStats.sort((a, b) => parseFloat(b.average) - parseFloat(a.average));
      
      const embed = {
        title: `📊 Reporte Semanal - ${weekKey}`,
        description: `Resumen de la semana del ${weekKey}`,
        color: 0x7c6af7,
        fields: [
          {
            name: '📈 Estadísticas Globales',
            value: `**Media Global:** ${globalAvg}/10\n**Total Miembros:** ${weekData.members.length}\n**Total Evaluaciones:** ${totalEntries}`,
            inline: false
          }
        ],
        timestamp: new Date().toISOString(),
        footer: { text: 'Panel de Seguimiento AZ' }
      };
      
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
      
      const response = await fetch(webhookURL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: 'Panel de Seguimiento',
          embeds: [embed]
        })
      });
      
      if (response.ok) {
        console.log('✅ Reporte semanal enviado a Discord');
        await apiSet('last_discord_report', weekKey);
      } else {
        console.error('❌ Error al enviar reporte a Discord:', response.status);
      }
    } catch (error) {
      console.error('❌ Error al enviar reporte a Discord:', error);
    }
  },

  // ── HISTORIAL ─────────────────────────────────────
  async getHistory() {
    const histIdx = await apiGet('history_index');
    const idx = histIdx ? JSON.parse(histIdx) : [];
    const history = [];
    
    for (const w of idx) {
      const raw = await apiGet('history:' + w);
      if (raw) {
        history.push({ week: w, ...JSON.parse(raw) });
      }
    }
    
    return history.reverse();
  },

  // ── EXPORT / BACKUP ───────────────────────────────
  async exportAll() {
    const data = await apiGetAll();
    return JSON.stringify(data, null, 2);
  },

  async importAll(jsonStr) {
    try {
      const data = JSON.parse(jsonStr);
      await apiSetMultiple(data);
      return true;
    } catch { 
      return false; 
    }
  }
};
