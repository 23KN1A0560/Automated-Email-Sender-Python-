import { useState, useEffect } from 'react';
import { Users, Plus, Trash2, Upload } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

type EmailRecipient = Database['public']['Tables']['email_recipients']['Row'];

export default function RecipientManager() {
  const [recipients, setRecipients] = useState<EmailRecipient[]>([]);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [csvFile, setCsvFile] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadRecipients();
  }, []);

  const loadRecipients = async () => {
    const { data, error } = await supabase
      .from('email_recipients')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setRecipients(data);
    }
  };

  const addRecipient = async () => {
    if (!newEmail.trim()) {
      alert('Please enter an email address');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(newEmail)) {
      alert('Please enter a valid email address');
      return;
    }

    setIsLoading(true);
    try {
      const { error } = await supabase
        .from('email_recipients')
        .insert({
          email: newEmail,
          name: newName,
        });

      if (error) throw error;

      setNewEmail('');
      setNewName('');
      loadRecipients();
    } catch (error) {
      console.error('Error adding recipient:', error);
      alert('Failed to add recipient');
    } finally {
      setIsLoading(false);
    }
  };

  const deleteRecipient = async (id: string) => {
    if (!confirm('Are you sure you want to delete this recipient?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('email_recipients')
        .delete()
        .eq('id', id);

      if (error) throw error;

      loadRecipients();
    } catch (error) {
      console.error('Error deleting recipient:', error);
      alert('Failed to delete recipient');
    }
  };

  const handleCsvUpload = async () => {
    if (!csvFile) {
      alert('Please select a CSV file');
      return;
    }

    setIsLoading(true);
    try {
      const text = await csvFile.text();
      const lines = text.split('\n');
      const recipientsToAdd = [];

      for (let i = 1; i < lines.length; i++) {
        const line = lines[i].trim();
        if (!line) continue;

        const [email, name] = line.split(',').map(s => s.trim());
        if (email) {
          recipientsToAdd.push({ email, name: name || '' });
        }
      }

      if (recipientsToAdd.length === 0) {
        alert('No valid recipients found in CSV');
        return;
      }

      const { error } = await supabase
        .from('email_recipients')
        .insert(recipientsToAdd);

      if (error) throw error;

      alert(`Successfully added ${recipientsToAdd.length} recipient(s)`);
      setCsvFile(null);
      loadRecipients();
    } catch (error) {
      console.error('Error uploading CSV:', error);
      alert('Failed to upload CSV');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
        <Users className="w-6 h-6" />
        Recipients ({recipients.length})
      </h2>

      <div className="space-y-6">
        <div className="space-y-3">
          <h3 className="font-semibold text-gray-700">Add Recipient</h3>
          <div className="flex gap-2">
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="Email address"
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Name (optional)"
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <button
              onClick={addRecipient}
              disabled={isLoading}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Plus className="w-4 h-4" />
              Add
            </button>
          </div>
        </div>

        <div className="border-t pt-6 space-y-3">
          <h3 className="font-semibold text-gray-700">Upload CSV</h3>
          <p className="text-sm text-gray-600">
            CSV format: email,name (first row should be headers)
          </p>
          <div className="flex gap-2">
            <input
              type="file"
              accept=".csv"
              onChange={(e) => setCsvFile(e.target.files?.[0] || null)}
              className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <button
              onClick={handleCsvUpload}
              disabled={isLoading || !csvFile}
              className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Upload className="w-4 h-4" />
              Upload
            </button>
          </div>
        </div>

        <div className="border-t pt-6">
          <h3 className="font-semibold text-gray-700 mb-3">Recipient List</h3>
          <div className="space-y-2 max-h-96 overflow-y-auto">
            {recipients.length === 0 ? (
              <p className="text-gray-500 text-center py-8">No recipients added yet</p>
            ) : (
              recipients.map((recipient) => (
                <div
                  key={recipient.id}
                  className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100"
                >
                  <div>
                    <p className="font-medium text-gray-800">{recipient.email}</p>
                    {recipient.name && (
                      <p className="text-sm text-gray-600">{recipient.name}</p>
                    )}
                  </div>
                  <button
                    onClick={() => deleteRecipient(recipient.id)}
                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
