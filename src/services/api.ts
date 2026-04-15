import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';

export const supabase = createClient(supabaseUrl, supabaseKey);

export const authService = {
  login: async (credentials: any) => {
    // For demo purposes, we auto-login since real auth wasn't requested strictly.
    // Replace with supabase.auth.signInWithPassword later
    return { data: { token: 'demo-token', user: { role: 'citizen' } } };
  },
  signup: async (userData: any) => {
    return { data: { token: 'demo-token' } };
  }
};

export const complaintService = {
  getComplaints: async () => {
    const { data, error } = await supabase
      .from('complaints')
      .select('*')
      .order('createdAt', { ascending: false });
    
    if (error) throw error;
    // Map id to _id so the UI doesn't break
    return { data: data.map(d => ({ ...d, _id: d.id })) };
  },

  getComplaintLogs: async (id: string) => {
    const { data, error } = await supabase
      .from('audit_logs')
      .select('*')
      .eq('complaintId', id)
      .order('timestamp', { ascending: true });
    
    if (error) throw error;
    return { data };
  },

  createComplaint: async (formData: FormData) => {
    let imageUrl = null;
    
    const imageFile = formData.get('image') as File;
    if (imageFile && imageFile.size > 0) {
      const fileExt = imageFile.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('complaints')
        .upload(fileName, imageFile);
        
      if (uploadError) console.error('Upload Error:', uploadError);
      else {
        const { data: { publicUrl } } = supabase.storage.from('complaints').getPublicUrl(fileName);
        imageUrl = publicUrl;
      }
    }

    // Convert location to JSON
    let location = null;
    if (formData.get('lat') && formData.get('lng')) {
      location = {
        lat: parseFloat(formData.get('lat') as string),
        lng: parseFloat(formData.get('lng') as string),
        address: formData.get('address')
      };
    }

    const { data, error } = await supabase
      .from('complaints')
      .insert({
        title: formData.get('title'),
        description: formData.get('description'),
        category: formData.get('category'),
        priority: formData.get('priority') || 'medium',
        imageUrl: imageUrl,
        location: location
      })
      .select()
      .single();

    if (error) throw error;
    
    // Add Audit Log
    await supabase.from('audit_logs').insert({
      complaintId: data.id,
      action: 'CREATED',
      status: 'Pending',
      previousHash: '0000000000000000000000000000000000000000000000000000000000000000'
    });

    return { data: { ...data, _id: data.id } };
  },

  updateComplaint: async (id: string, formData: FormData) => {
    const status = formData.get('status');
    const updatePayload: any = {};
    if (status) updatePayload.status = status;

    const { data, error } = await supabase
      .from('complaints')
      .update(updatePayload)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    
    if (status) {
      const action = status === 'Resolved' ? 'RESOLVED' : 'STATUS_UPDATE';
      await supabase.from('audit_logs').insert({
        complaintId: data.id,
        action: action,
        status: status as string,
        previousHash: '0000000000000000000000000000000000000000000000000000000000000000'
      });
    }

    return { data: { ...data, _id: data.id } };
  }
};

export const reportService = {
  downloadReport: (format: 'pdf' | 'csv', userId?: string) => {
    alert(`Supabase dynamic ${format.toUpperCase()} generation coming soon!`);
  }
};

export default supabase;
