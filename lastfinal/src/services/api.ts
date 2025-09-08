// API service to replace IndexedDB with MySQL backend
// Get the correct API URL for Replit environment
const getApiBaseUrl = () => {
  if (typeof window === 'undefined') return 'http://localhost:3002/api';
  
  const hostname = window.location.hostname;
  const protocol = window.location.protocol;
  
  // For Replit environment, use the same host but different port
  if (hostname.includes('replit.dev') || hostname.includes('replit.app')) {
    // For Replit, construct URL with the correct format
    const replitDomain = hostname;
    return `${protocol}//${replitDomain.replace(/:\d+/, '')}:3002/api`;
  }
  
  // For localhost development
  if (hostname === 'localhost' || hostname === '127.0.0.1') {
    return 'http://localhost:3002/api';
  }
  
  // Default fallback
  return `${protocol}//${hostname}:3002/api`;
};

const API_BASE_URL = getApiBaseUrl();

class ApiService {
  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const url = `${API_BASE_URL}${endpoint}`;
    const config: RequestInit = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
      ...options,
    };

    console.log('API Request:', { url, method: options.method || 'GET' });
    const response = await fetch(url, config);
    
    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Network error' }));
      // Surface full backend error payload so callers can parse details
      throw new Error(JSON.stringify(error));
    }

    return response.json();
  }

  // Authentication methods
  async authenticateUser(email: string, password: string, role: string) {
    return this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ gmail: email, password, role }),
    });
  }

  async changeUserPassword(userId: string, currentPassword: string, newPassword: string) {
    return this.request('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ userId, currentPassword, newPassword }),
    });
  }

  async forgotPassword(email: string, role: string) {
    return this.request('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ gmail: email, role }),
    });
  }

  // Students methods
  async getStudents() {
    return this.request('/students');
  }

  async getStudent(rollNumber: string) {
    return this.request(`/students/${rollNumber}`);
  }

  async createStudent(studentData: any) {
    return this.request('/students', {
      method: 'POST',
      body: JSON.stringify(studentData),
    });
  }

  async updateStudent(rollNumber: string, studentData: any) {
    return this.request(`/students/${rollNumber}`, {
      method: 'PUT',
      body: JSON.stringify(studentData),
    });
  }

  async deleteStudent(rollNumber: string) {
    return this.request(`/students/${rollNumber}`, {
      method: 'DELETE',
    });
  }

  async getStudentsByMentor(mentorName: string) {
    return this.request(`/students/mentor/${encodeURIComponent(mentorName)}`);
  }

  // Mentors methods
  async getMentors() {
    return this.request('/mentors');
  }

  async getMentor(id: string) {
    return this.request(`/mentors/${id}`);
  }

  async createMentor(mentorData: any) {
    return this.request('/mentors', {
      method: 'POST',
      body: JSON.stringify(mentorData),
    });
  }

  async updateMentor(id: string, mentorData: any) {
    return this.request(`/mentors/${id}`, {
      method: 'PUT',
      body: JSON.stringify(mentorData),
    });
  }

  async deleteMentor(id: string) {
    return this.request(`/mentors/${id}`, {
      method: 'DELETE',
    });
  }

  // Counselors methods
  async getCounselors() {
    return this.request('/counselors');
  }

  async getCounselor(id: string) {
    return this.request(`/counselors/${id}`);
  }

  async createCounselor(counselorData: any) {
    return this.request('/counselors', {
      method: 'POST',
      body: JSON.stringify(counselorData),
    });
  }

  async updateCounselor(id: string, counselorData: any) {
    return this.request(`/counselors/${id}`, {
      method: 'PUT',
      body: JSON.stringify(counselorData),
    });
  }

  async deleteCounselor(id: string) {
    return this.request(`/counselors/${id}`, {
      method: 'DELETE',
    });
  }

  // Assessments methods
  async getCounselingAssessments() {
    return this.request('/assessments');
  }

  async getCounselingAssessment(rollNumber: string) {
    return this.request(`/assessments/${rollNumber}`);
  }

  async createCounselingAssessment(assessmentData: any) {
    return this.request('/assessments', {
      method: 'POST',
      body: JSON.stringify(assessmentData),
    });
  }

  async updateCounselingAssessment(id: string, assessmentData: any) {
    return this.request(`/assessments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(assessmentData),
    });
  }

  async deleteCounselingAssessment(id: string) {
    return this.request(`/assessments/${id}`, {
      method: 'DELETE',
    });
  }

  async getAssessmentsByStatus(status: string) {
    return this.request(`/assessments/status/${status}`);
  }

  // Personality methods
  async getPersonalityQuestions() {
    return this.request('/personality/questions');
  }

  async savePersonalityResponses(responses: any[]) {
    return this.request('/personality/responses', {
      method: 'POST',
      body: JSON.stringify(responses),
    });
  }

  async getPersonalityResponses(sessionId: string) {
    return this.request(`/personality/responses/${sessionId}`);
  }

  async savePersonalityResults(resultData: any) {
    return this.request('/personality/results', {
      method: 'POST',
      body: JSON.stringify(resultData),
    });
  }

  async getPersonalityResults() {
    return this.request('/personality/results');
  }

  async getPersonalityResultByRoll(rollNo: string) {
    return this.request(`/personality/results/roll/${rollNo}`);
  }

  async getPersonalityResultBySession(sessionId: string) {
    return this.request(`/personality/results/session/${sessionId}`);
  }

  // Portal data methods
  async getAdminPortalData() {
    return this.request('/portal/admin');
  }

  async getMentorPortalData() {
    return this.request('/portal/mentor');
  }

  async updateAdminPortalData(rollNo: string, data: any) {
    return this.request(`/portal/admin/${rollNo}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async updateMentorPortalData(rollNo: string, data: any) {
    return this.request(`/portal/mentor/${rollNo}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async getAdminPortalDataByRoll(rollNo: string) {
    return this.request(`/portal/admin/${rollNo}`);
  }

  async getMentorPortalDataByRoll(rollNo: string) {
    return this.request(`/portal/mentor/${rollNo}`);
  }

  // Upload methods
  async getCredentials() {
    return this.request('/auth/credentials');
  }

  async insertCredentials(credentials: any[]) {
    return this.request('/auth/credentials/bulk', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  }

  async insertStudents(students: any[]) {
    // Implement a backend route if needed; for now insert sequentially
    const results = [] as any[];
    for (const s of students) {
      const r = await this.createStudent(s);
      results.push(r);
    }
    return { error: null, results };
  }

  async insertMentors(mentors: any[]) {
    const results = [] as any[];
    for (const m of mentors) {
      try {
        const r = await this.createMentor(m);
        results.push(r);
      } catch (err) {
        // ignore duplicates
      }
    }
    return { error: null, results };
  }
  async uploadCredentials(file: File) {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE_URL}/upload/credentials`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Network error' }));
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    return response.json();
  }

  async uploadStudents(file: File) {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE_URL}/upload/students`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ error: 'Network error' }));
      throw new Error(error.error || `HTTP ${response.status}`);
    }

    return response.json();
  }

  async getUploadLogs() {
    return this.request('/upload/logs');
  }

  // Generic query methods (for compatibility with existing code)
  async select(table: string, where?: any, orderBy?: string): Promise<any[]> {
    // Map table names to appropriate API endpoints
    const tableMap: Record<string, string> = {
      'students': '/students',
      'mentors': '/mentors',
      'counselors': '/counselors',
      'counseling_assessments': '/assessments',
      'personality_questions': '/personality/questions',
      'personality_responses': '/personality/responses',
      'personality_results': '/personality/results',
      'admin_portal_data': '/portal/admin',
      'mentor_portal_data': '/portal/mentor',
      'credentials': '/auth/credentials', // This would need a new endpoint
    };

    const endpoint = tableMap[table];
    if (!endpoint) {
      throw new Error(`Table ${table} not supported in API`);
    }

    // Handle specific where clause for portal data
    if ((table === 'admin_portal_data' || table === 'mentor_portal_data') && where?.roll_no) {
      try {
        const specificEndpoint = table === 'admin_portal_data' 
          ? `/portal/admin/${where.roll_no}`
          : `/portal/mentor/${where.roll_no}`;
        const data = await this.request(specificEndpoint);
        return [data]; // Return as array for consistency
      } catch (error) {
        // If not found, return empty array
        return [];
      }
    }

    const data = await this.request(endpoint);
    return Array.isArray(data) ? data : [data];
  }

  async insert(table: string, data: any): Promise<any> {
    // Map table names to appropriate API endpoints
    const tableMap: Record<string, (data: any) => Promise<any>> = {
      'students': (data) => this.createStudent(data),
      'mentors': (data) => this.createMentor(data),
      'counselors': (data) => this.createCounselor(data),
      'counseling_assessments': (data) => this.createCounselingAssessment(data),
      'personality_responses': (data) => this.savePersonalityResponses(Array.isArray(data) ? data : [data]),
      'personality_results': (data) => this.savePersonalityResults(data),
      'admin_portal_data': (data) => this.updateAdminPortalData(data.roll_no, data),
      'mentor_portal_data': (data) => this.updateMentorPortalData(data.roll_no, data),
    };

    const insertFunction = tableMap[table];
    if (!insertFunction) {
      throw new Error(`Table ${table} not supported for insert in API`);
    }

    return insertFunction(data);
  }

  async update(table: string, data: any, where: any): Promise<boolean> {
    // Map table names to appropriate API endpoints
    const tableMap: Record<string, (id: string, data: any) => Promise<any>> = {
      'students': (id, data) => this.updateStudent(id, data),
      'mentors': (id, data) => this.updateMentor(id, data),
      'counselors': (id, data) => this.updateCounselor(id, data),
      'counseling_assessments': (id, data) => this.updateCounselingAssessment(id, data),
      'admin_portal_data': (rollNo, data) => this.updateAdminPortalData(rollNo, data),
      'mentor_portal_data': (rollNo, data) => this.updateMentorPortalData(rollNo, data),
    };

    const updateFunction = tableMap[table];
    if (!updateFunction) {
      throw new Error(`Table ${table} not supported for update in API`);
    }

    // Extract ID from where clause
    const id = where.id || where.roll_no || where.roll_number;
    if (!id) {
      throw new Error('ID not found in where clause');
    }

    await updateFunction(id, data);
    return true;
  }

  async delete(table: string, where: any): Promise<boolean> {
    // Map table names to appropriate API endpoints
    const tableMap: Record<string, (id: string) => Promise<any>> = {
      'students': (id) => this.deleteStudent(id),
      'mentors': (id) => this.deleteMentor(id),
      'counselors': (id) => this.deleteCounselor(id),
      'counseling_assessments': (id) => this.deleteCounselingAssessment(id),
    };

    const deleteFunction = tableMap[table];
    if (!deleteFunction) {
      throw new Error(`Table ${table} not supported for delete in API`);
    }

    // Extract ID from where clause
    const id = where.id || where.roll_no || where.roll_number;
    if (!id) {
      throw new Error('ID not found in where clause');
    }

    await deleteFunction(id);
    return true;
  }

  // Clear all data (for testing)
  async clearAllData(): Promise<void> {
    await this.request('/portal/admin/clear', { method: 'POST' });
  }
}

// Create and export a singleton instance
const apiService = new ApiService();
export { apiService };
export default apiService;
