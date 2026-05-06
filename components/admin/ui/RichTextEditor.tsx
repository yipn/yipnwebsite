'use client';

import { useEffect } from 'react';
import { useEditor, EditorContent, Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import TextAlign from '@tiptap/extension-text-align';
import { 
  Bold, 
  Italic, 
  Underline as UnderlineIcon, 
  List, 
  ListOrdered, 
  Quote, 
  Undo, 
  Redo, 
  Link as LinkIcon,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Heading1,
  Heading2,
  Heading3,
  Eraser
} from 'lucide-react';

interface RichTextEditorProps {
  content: string;
  onChange: (content: string) => void;
  placeholder?: string;
  minHeight?: number;
  label?: string;
}

const MenuBar = ({ editor }: { editor: Editor | null }) => {
  if (!editor) return null;

  const setLink = () => {
    const previousUrl = editor.getAttributes('link').href;
    const url = window.prompt('URL', previousUrl);
    if (url === null) return;
    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run();
  };

  const buttons = [
    { icon: <Bold size={16} />, action: () => editor.chain().focus().toggleBold().run(), active: editor.isActive('bold'), label: 'Bold' },
    { icon: <Italic size={16} />, action: () => editor.chain().focus().toggleItalic().run(), active: editor.isActive('italic'), label: 'Italic' },
    { icon: <UnderlineIcon size={16} />, action: () => editor.chain().focus().toggleUnderline().run(), active: editor.isActive('underline'), label: 'Underline' },
    { icon: <Eraser size={16} />, action: () => editor.chain().focus().unsetAllMarks().clearNodes().run(), active: false, label: 'Clear Formatting' },
    { separator: true },
    { icon: <Heading1 size={16} />, action: () => editor.chain().focus().toggleHeading({ level: 1 }).run(), active: editor.isActive('heading', { level: 1 }), label: 'H1' },
    { icon: <Heading2 size={16} />, action: () => editor.chain().focus().toggleHeading({ level: 2 }).run(), active: editor.isActive('heading', { level: 2 }), label: 'H2' },
    { icon: <Heading3 size={16} />, action: () => editor.chain().focus().toggleHeading({ level: 3 }).run(), active: editor.isActive('heading', { level: 3 }), label: 'H3' },
    { separator: true },
    { icon: <AlignLeft size={16} />, action: () => editor.chain().focus().setTextAlign('left').run(), active: editor.isActive({ textAlign: 'left' }), label: 'Align Left' },
    { icon: <AlignCenter size={16} />, action: () => editor.chain().focus().setTextAlign('center').run(), active: editor.isActive({ textAlign: 'center' }), label: 'Align Center' },
    { icon: <AlignRight size={16} />, action: () => editor.chain().focus().setTextAlign('right').run(), active: editor.isActive({ textAlign: 'right' }), label: 'Align Right' },
    { separator: true },
    { icon: <List size={16} />, action: () => editor.chain().focus().toggleBulletList().run(), active: editor.isActive('bulletList'), label: 'Bullet List' },
    { icon: <ListOrdered size={16} />, action: () => editor.chain().focus().toggleOrderedList().run(), active: editor.isActive('orderedList'), label: 'Ordered List' },
    { icon: <Quote size={16} />, action: () => editor.chain().focus().toggleBlockquote().run(), active: editor.isActive('blockquote'), label: 'Quote' },
    { icon: <LinkIcon size={16} />, action: setLink, active: editor.isActive('link'), label: 'Link' },
    { separator: true },
    { icon: <Undo size={16} />, action: () => editor.chain().focus().undo().run(), disabled: !editor.can().undo(), label: 'Undo' },
    { icon: <Redo size={16} />, action: () => editor.chain().focus().redo().run(), disabled: !editor.can().redo(), label: 'Redo' },
  ];

  return (
    <div className="flex flex-wrap items-center gap-1 p-2 border-b border-[var(--color-pale)] bg-[var(--color-light-cream)]/50">
      {buttons.map((btn, i) => {
        if ('separator' in btn) return <div key={i} className="w-[1px] h-4 bg-[var(--color-pale)] mx-1" />;
        return (
          <button
            key={i}
            type="button"
            onClick={btn.action}
            disabled={'disabled' in btn ? btn.disabled : false}
            className={`p-1.5 rounded transition-colors ${
              'active' in btn && btn.active 
                ? 'bg-[var(--color-tan)] text-white' 
                : 'text-[var(--color-muted)] hover:bg-[var(--color-pale)]'
            } ${('disabled' in btn && btn.disabled) ? 'opacity-30 cursor-not-allowed' : ''}`}
            title={btn.label}
          >
            {btn.icon}
          </button>
        );
      })}
    </div>
  );
};

export function RichTextEditor({ content, onChange, placeholder = 'Write something...', minHeight = 200, label }: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        link: {
          openOnClick: false,
          HTMLAttributes: {
            class: 'text-[var(--color-tan)] underline underline-offset-4 font-medium',
          },
        },
      }),
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      Placeholder.configure({
        placeholder,
      }),
    ],
    immediatelyRender: false,
    content,
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },
    editorProps: {
      attributes: {
        class: 'prose prose-sm max-w-none focus:outline-none p-4 min-h-[inherit]',
      },
    },
  });

  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  return (
    <div className="space-y-2">
      {label && (
        <label className="text-[12px] font-bold text-[var(--color-dark)] uppercase tracking-wider">
          {label}
        </label>
      )}
      <div 
        className="border border-[var(--color-pale)] rounded-xl overflow-hidden bg-white focus-within:border-[var(--color-tan)] transition-colors"
        style={{ minHeight }}
      >
        <MenuBar editor={editor} />
        <EditorContent editor={editor} className="min-h-[inherit]" />
      </div>

      <style jsx global>{`
        .tiptap p.is-editor-empty:first-child::before {
          content: attr(data-placeholder);
          float: left;
          color: var(--color-muted);
          pointer-events: none;
          height: 0;
        }
        .tiptap p {
          margin-bottom: 1em;
        }
        .tiptap h1 { font-size: 1.8em; font-weight: bold; margin: 1em 0 0.5em; color: var(--color-dark); }
        .tiptap h2 { font-size: 1.5em; font-weight: bold; margin: 1em 0 0.5em; color: var(--color-dark); }
        .tiptap h3 { font-size: 1.2em; font-weight: bold; margin: 1em 0 0.5em; color: var(--color-dark); }
        .tiptap ul { list-style-type: disc; padding-left: 1.5em; margin-bottom: 1em; }
        .tiptap ol { list-style-type: decimal; padding-left: 1.5em; margin-bottom: 1em; }
        .tiptap blockquote { border-left: 4px solid var(--color-pale); padding-left: 1em; font-style: italic; color: var(--color-muted); }
      `}</style>
    </div>
  );
}
