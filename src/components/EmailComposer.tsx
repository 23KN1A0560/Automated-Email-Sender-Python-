import { useState, useEffect } from 'react';
import { Send, Save, FileText } from 'lucide-react';
import { supabase } from '../lib/supabase';
import type { Database } from '../lib/database.types';

type EmailTemplate = Database['public']['Tables']['email_templates']['Row'];

interface EmailComposerProps {
  onSendComplete: () => void;
}

export default function EmailComposer({ onSendComplete }: EmailComposerProps) {
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [templateName, setTemplateName] = useState('');
  const [templates, setTemplates] = useState<EmailTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<string>('');
  const [isSending, setIsSending] = useState(false);
  const [isSavingTemplate, setIsSavingTemplate] = useState(false);
  const [showTemplateForm, setShowTemplateForm] = useState(false);

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    const { data, error } = await supabase
      .from('email_templates')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setTemplates(data);
    }
  };

  const handleTemplateSelect = (templateId: string) => {
    const template = templates.find(t => t.id === templateId);
    if (template) {
      setSubject(template.subject);
      setBody(template.body);
      setSelectedTemplate(templateId);
    }
  };

  const saveTemplate = async () => {
    if (!templateName.trim() || !subject.trim() || !body.trim()) {
      alert('Please fill in template name, subject, and body');
      return;
    }

    setIsSavingTemplate(true);
    try {
      const { error } = await supabase
        .from('email_templates')
        .insert({
          name: templateName,
          subject,
          body,
        });

      if (error) throw error;

      alert('Template saved successfully!');
      setTemplateName('');
      setShowTemplateForm(false);
      loadTemplates();
    } catch (error) {
      console.error('Error saving template:', error);
      alert('Failed to save template');
    } finally {
      setIsSavingTemplate(false);
    }
  };

  const sendToRecipients = async () => {
    if (!subject.trim() || !body.trim()) {
      alert('Please fill in subject and body');
      return;
    }

    setIsSending(true);
    try {
      const { data: recipients, error: recipientsError } = await supabase
        .from('email_recipients')
        .select('*');

      if (recipientsError) throw recipientsError;

      if (!recipients || recipients.length === 0) {
        alert('No recipients found. Please add recipients first.');
        setIsSending(false);
        return;
      }

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

      for (const recipient of recipients) {
        let personalizedBody = body;
        personalizedBody = personalizedBody.replace(/\{name\}/g, recipient.name || recipient.email);
        personalizedBody = personalizedBody.replace(/\{email\}/g, recipient.email);

        if (recipient.custom_data) {
          Object.keys(recipient.custom_data).forEach(key => {
            personalizedBody = personalizedBody.replace(
              new RegExp(`\\{${key}\\}`, 'g'),
              recipient.custom_data[key]
            );
          });
        }

        const response = await fetch(`${supabaseUrl}/functions/v1/send-email`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${supabaseKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            recipient_email: recipient.email,
            recipient_name: recipient.name,
            subject,
            body: personalizedBody,
          }),
        });

        if (!response.ok) {
          console.error(`Failed to send email to ${recipient.email}`);
        }
      }

      alert(`Emails sent to ${recipients.length} recipient(s)!`);
      onSendComplete();
    } catch (error) {
      console.error('Error sending emails:', error);
      alert('Failed to send emails');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6">
      <h2 className="text-2xl font-bold text-gray-800 mb-6 flex items-center gap-2">
        <Send className="w-6 h-6" />
        Compose Email
      </h2>

      <div className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Load Template
          </label>
          <select
            value={selectedTemplate}
            onChange={(e) => handleTemplateSelect(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="">Select a template...</option>
            {templates.map((template) => (
              <option key={template.id} value={template.id}>
                {template.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Subject
          </label>
          <input
            type="text"
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            placeholder="Enter email subject"
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">
            Body
          </label>
          <textarea
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Enter email body. Use {name}, {email} for personalization"
            rows={10}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <p className="text-xs text-gray-500 mt-1">
            Use placeholders like {'{name}'} or {'{email}'} for personalization
          </p>
        </div>

        {!showTemplateForm ? (
          <button
            onClick={() => setShowTemplateForm(true)}
            className="flex items-center gap-2 text-blue-600 hover:text-blue-700 text-sm font-medium"
          >
            <FileText className="w-4 h-4" />
            Save as Template
          </button>
        ) : (
          <div className="border border-gray-200 rounded-lg p-4 space-y-3">
            <input
              type="text"
              value={templateName}
              onChange={(e) => setTemplateName(e.target.value)}
              placeholder="Template name"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
            <div className="flex gap-2">
              <button
                onClick={saveTemplate}
                disabled={isSavingTemplate}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Save className="w-4 h-4" />
                {isSavingTemplate ? 'Saving...' : 'Save Template'}
              </button>
              <button
                onClick={() => {
                  setShowTemplateForm(false);
                  setTemplateName('');
                }}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        <button
          onClick={sendToRecipients}
          disabled={isSending}
          className="w-full flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
        >
          <Send className="w-5 h-5" />
          {isSending ? 'Sending...' : 'Send to All Recipients'}
        </button>
      </div>
    </div>
  );
}
