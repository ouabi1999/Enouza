
import React, { useEffect, useState } from "react";
import styled from "styled-components";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Link from "@tiptap/extension-link";
import Underline from "@tiptap/extension-underline";

import {
  MdArrowBack,
  MdSave,
  MdAdd,
  MdFormatBold,
  MdFormatItalic,
  MdFormatUnderlined,
  MdFormatListBulleted,
  MdFormatListNumbered,
  MdTitle,
  MdImage,
  MdLink,
  MdUndo,
  MdRedo,
  MdVisibility,
  MdEdit,
  MdDesktopWindows,
  MdPhoneIphone,
} from "react-icons/md";

import {
  createEmailCampaign,
  getEmailCampaignDetails,
  updateEmailCampaign,
} from "../../../Services/emailMarketingService";

const CampaignForm = ({ campaignId, onBack, onSaved }) => {
  const isEditing = Boolean(campaignId);

  const [subject, setSubject] = useState("");
  const [previewText, setPreviewText] = useState("");
  const [activeView, setActiveView] = useState("edit");
  const [previewDevice, setPreviewDevice] = useState("desktop");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Image.configure({
        inline: false,
        allowBase64: false,
      }),
      Link.configure({
        openOnClick: false,
        HTMLAttributes: {
          target: "_blank",
          rel: "noopener noreferrer",
        },
      }),
    ],
    content: `
      <h1>Light, beautifully sculpted.</h1>
      <p>Discover lighting that brings warmth, character and timeless elegance into your home.</p>
      <p>Explore our carefully curated collection of lighting designs.</p>
    `,
    editorProps: {
      attributes: {
        class: "email-editor",
      },
    },
  });

  useEffect(() => {
    if (!isEditing || !editor) return;

    let mounted = true;

    const fetchCampaign = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getEmailCampaignDetails(campaignId);

        if (!mounted) return;

        if (data.status !== "draft") {
          setError("Only draft campaigns can be edited.");
          return;
        }

        setSubject(data.subject || "");
        setPreviewText(data.preview_text || "");

        editor.commands.setContent(
          data.content || "<p>Start writing your email...</p>"
        );
      } catch (err) {
        console.error(err);

        if (mounted) {
          setError(
            err.response?.data?.error ||
            err.response?.data?.detail ||
            "Unable to load campaign."
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };

    fetchCampaign();

    return () => {
      mounted = false;
    };
  }, [campaignId, isEditing, editor]);

  const addImage = () => {
    if (!editor) return;

    const url = window.prompt("Enter your image URL:");

    if (!url) return;

    if (!/^https?:\/\//i.test(url)) {
      setError("Please enter a valid image URL.");
      return;
    }

    editor.chain().focus().setImage({ src: url }).run();
    setError("");
  };

  const addLink = () => {
    if (!editor) return;

    const previousUrl = editor.getAttributes("link").href || "";
    const url = window.prompt("Enter the link URL:", previousUrl);

    if (url === null) return;

    if (!url.trim()) {
      editor.chain().focus().unsetLink().run();
      return;
    }

    if (!/^https?:\/\//i.test(url)) {
      setError("Please enter a valid link beginning with https://");
      return;
    }

    editor.chain().focus().setLink({ href: url.trim() }).run();
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!subject.trim()) {
      setError("Please enter an email subject.");
      return;
    }

    if (!editor || editor.isEmpty) {
      setError("Please add some email content.");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        subject: subject.trim(),
        content: editor.getHTML(),
      };

      if (isEditing) {
        const response = await updateEmailCampaign(campaignId, payload);
        onSaved?.(response);
      } else {
        const response = await createEmailCampaign(payload);
        onSaved?.(response);
      }
    } catch (err) {
      console.error("Save campaign error:", err);

      setError(
        err.response?.data?.error ||
        err.response?.data?.detail ||
        "Unable to save campaign."
      );
    } finally {
      setSaving(false);
    }
  };

  if (!editor && !loading) {
    return <CampaignMessage>Loading editor...</CampaignMessage>;
  }

  return (
    <CreateCampaignContent>
      <CreateCampaignHeader>
        <div>
          <h2>{isEditing ? "Edit campaign" : "Create a campaign"}</h2>
          <p>Design a beautiful email for your Enouza subscribers.</p>
        </div>

        <BackButton type="button" onClick={onBack}>
          <MdArrowBack /> Back
        </BackButton>
      </CreateCampaignHeader>

      <CreateCampaignCard>
        {loading ? (
          <CampaignMessage>Loading campaign...</CampaignMessage>
        ) : (
          <form onSubmit={handleSubmit}>
            <FormGroup>
              <FormLabel>Email subject</FormLabel>
              <FormInput
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Light, beautifully sculpted."
                maxLength={250}
                required
              />
            </FormGroup>

            <FormGroup>
              <FormLabel>Preview text</FormLabel>
              <FormInput
                value={previewText}
                onChange={(e) => setPreviewText(e.target.value)}
                placeholder="A short message shown beside your subject in the inbox."
                maxLength={200}
              />
            </FormGroup>

            <ViewTabs>
              <ViewTab
                type="button"
                $active={activeView === "edit"}
                onClick={() => setActiveView("edit")}
              >
                <MdEdit /> Edit email
              </ViewTab>

              <ViewTab
                type="button"
                $active={activeView === "preview"}
                onClick={() => setActiveView("preview")}
              >
                <MdVisibility /> Preview
              </ViewTab>
            </ViewTabs>

            {activeView === "edit" ? (
              <EditorWrapper>
                <EditorToolbar>
                  <ToolbarButton
                    type="button"
                    title="Bold"
                    $active={editor?.isActive("bold")}
                    onClick={() => editor?.chain().focus().toggleBold().run()}
                  >
                    <MdFormatBold />
                  </ToolbarButton>

                  <ToolbarButton
                    type="button"
                    title="Italic"
                    $active={editor?.isActive("italic")}
                    onClick={() => editor?.chain().focus().toggleItalic().run()}
                  >
                    <MdFormatItalic />
                  </ToolbarButton>

                  <ToolbarButton
                    type="button"
                    title="Underline"
                    $active={editor?.isActive("underline")}
                    onClick={() => editor?.chain().focus().toggleUnderline().run()}
                  >
                    <MdFormatUnderlined />
                  </ToolbarButton>

                  <ToolbarDivider />

                  <ToolbarButton
                    type="button"
                    title="Heading"
                    $active={editor?.isActive("heading", { level: 1 })}
                    onClick={() => editor?.chain().focus().toggleHeading({ level: 1 }).run()}
                  >
                    <MdTitle />
                  </ToolbarButton>

                  <ToolbarButton
                    type="button"
                    title="Bullet list"
                    $active={editor?.isActive("bulletList")}
                    onClick={() => editor?.chain().focus().toggleBulletList().run()}
                  >
                    <MdFormatListBulleted />
                  </ToolbarButton>

                  <ToolbarButton
                    type="button"
                    title="Numbered list"
                    $active={editor?.isActive("orderedList")}
                    onClick={() => editor?.chain().focus().toggleOrderedList().run()}
                  >
                    <MdFormatListNumbered />
                  </ToolbarButton>

                  <ToolbarDivider />

                  <ToolbarButton
                    type="button"
                    title="Insert image URL"
                    onClick={addImage}
                  >
                    <MdImage />
                  </ToolbarButton>

                  <ToolbarButton
                    type="button"
                    title="Insert link"
                    $active={editor?.isActive("link")}
                    onClick={addLink}
                  >
                    <MdLink />
                  </ToolbarButton>

                  <ToolbarDivider />

                  <ToolbarButton
                    type="button"
                    title="Undo"
                    disabled={!editor?.can().undo()}
                    onClick={() => editor?.chain().focus().undo().run()}
                  >
                    <MdUndo />
                  </ToolbarButton>

                  <ToolbarButton
                    type="button"
                    title="Redo"
                    disabled={!editor?.can().redo()}
                    onClick={() => editor?.chain().focus().redo().run()}
                  >
                    <MdRedo />
                  </ToolbarButton>
                </EditorToolbar>

                <EditorContent editor={editor} />
              </EditorWrapper>
            ) : (
              <PreviewContainer>
                <PreviewToolbar>
                  <span>Email preview</span>

                  <div>
                    <DeviceButton
                      type="button"
                      $active={previewDevice === "desktop"}
                      onClick={() => setPreviewDevice("desktop")}
                    >
                      <MdDesktopWindows />
                    </DeviceButton>

                    <DeviceButton
                      type="button"
                      $active={previewDevice === "mobile"}
                      onClick={() => setPreviewDevice("mobile")}
                    >
                      <MdPhoneIphone />
                    </DeviceButton>
                  </div>
                </PreviewToolbar>

                <EmailPreview $device={previewDevice}>
                  <PreviewBrand>ENOUZA</PreviewBrand>

                  <PreviewSubject>
                    {subject || "Your email subject"}
                  </PreviewSubject>

                  <PreviewSnippet>
                    {previewText || "Your preview text"}
                  </PreviewSnippet>

                  <PreviewBody>
                    <div dangerouslySetInnerHTML={{
                      __html: editor?.getHTML() || ""
                    }} />
                  </PreviewBody>

                  <PreviewFooter>
                    Thoughtfully selected lighting for considered spaces.
                    <br />
                    ENOUZA · Unsubscribe
                  </PreviewFooter>
                </EmailPreview>
              </PreviewContainer>
            )}

            {error && <FormFeedback>{error}</FormFeedback>}

            <FormActions>
              <CancelButton
                type="button"
                onClick={onBack}
                disabled={saving}
              >
                Cancel
              </CancelButton>

              <SaveCampaignButton type="submit" disabled={saving || loading}>
                {saving ? "Saving..." : (
                  <>
                    {isEditing ? <MdSave /> : <MdAdd />}
                    {isEditing ? "Update campaign" : "Save campaign"}
                  </>
                )}
              </SaveCampaignButton>
            </FormActions>
          </form>
        )}
      </CreateCampaignCard>
    </CreateCampaignContent>
  );
};

export default CampaignForm;

// =====================================
// STYLES
// =====================================

const CreateCampaignContent = styled.div`
  padding: 35px 40px;
  @media (max-width: 600px) { padding: 20px 15px; }
`;

const CreateCampaignHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 25px;

  h2 {
    font-family: "Cormorant Garamond", Georgia, serif;
    font-size: 30px;
    font-weight: 500;
    margin: 0 0 6px;
  }

  p { color: #99938a; font-size: 12px; margin: 0; }
`;

const CreateCampaignCard = styled.div`
  max-width: 1000px;
  padding: 30px;
  background: #fff;
  border: 1px solid #eae7df;
  border-radius: 8px;
  @media (max-width: 600px) { padding: 20px 15px; }
`;

const FormGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 9px;
  margin-bottom: 22px;
`;

const FormLabel = styled.label`
  color: #1d1c1a;
  font-size: 12px;
  font-weight: 600;
`;

const FormInput = styled.input`
  width: 100%;
  box-sizing: border-box;
  padding: 13px 14px;
  border: 1px solid #ded9d0;
  border-radius: 5px;
  outline: none;
  color: #1d1c1a;
  font-family: inherit;
  font-size: 13px;
  &:focus { border-color: #b39a76; }
`;

const ViewTabs = styled.div`
  display: flex;
  gap: 8px;
  border-bottom: 1px solid #eae7df;
  margin: 15px 0 20px;
`;

const ViewTab = styled.button`
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 12px 15px;
  background: transparent;
  border: none;
  border-bottom: 2px solid ${({ $active }) => $active ? "#b39a76" : "transparent"};
  color: ${({ $active }) => $active ? "#1d1c1a" : "#99938a"};
  cursor: pointer;
  font-size: 12px;
`;

const EditorWrapper = styled.div`
  border: 1px solid #ded9d0;
  border-radius: 6px;
  overflow: hidden;

  .email-editor {
    min-height: 350px;
    padding: 25px;
    outline: none;
    color: #1d1c1a;
    font-size: 14px;
    line-height: 1.8;
  }

  .email-editor h1 { font-family: Georgia, serif; font-size: 30px; }
  .email-editor h2 { font-family: Georgia, serif; font-size: 24px; }
  .email-editor p { margin: 12px 0; }
  .email-editor img { max-width: 100%; height: auto; display: block; }
  .email-editor a { color: #8d704a; text-decoration: underline; }
  .email-editor ul, .email-editor ol { padding-left: 25px; }
`;

const EditorToolbar = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 5px;
  padding: 10px;
  background: #faf9f6;
  border-bottom: 1px solid #eae7df;
`;

const ToolbarButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 1px solid ${({ $active }) => $active ? "#b39a76" : "transparent"};
  border-radius: 4px;
  background: ${({ $active }) => $active ? "#eee8de" : "transparent"};
  color: #393630;
  font-size: 19px;
  cursor: pointer;
  &:hover { background: #eee8de; }
  &:disabled { opacity: 0.3; cursor: not-allowed; }
`;

const ToolbarDivider = styled.div`
  width: 1px;
  background: #ded9d0;
  margin: 4px 5px;
`;

const PreviewContainer = styled.div`
  padding: 15px;
  background: #f5f4f1;
  border-radius: 6px;
`;

const PreviewToolbar = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  font-size: 12px;
  color: #625e57;
`;

const DeviceButton = styled.button`
  border: 1px solid ${({ $active }) => $active ? "#b39a76" : "#ded9d0"};
  background: ${({ $active }) => $active ? "#eee8de" : "#fff"};
  padding: 7px;
  margin-left: 5px;
  border-radius: 4px;
  cursor: pointer;
`;

const EmailPreview = styled.div`
  width: ${({ $device }) => $device === "mobile" ? "375px" : "100%"};
  max-width: 100%;
  margin: auto;
  background: #f7f5f0;
  color: #1d1c1a;
  padding: 30px 20px;
  box-sizing: border-box;
  border: 1px solid #eae7df;
  overflow-wrap: anywhere;
`;

const PreviewBrand = styled.div`
  text-align: center;
  font-family: Georgia, serif;
  font-size: 27px;
  letter-spacing: 4px;
  margin-bottom: 25px;
`;

const PreviewSubject = styled.div`
  font-weight: 600;
  text-align: center;
  margin-bottom: 6px;
`;

const PreviewSnippet = styled.div`
  color: #99938a;
  text-align: center;
  font-size: 11px;
  margin-bottom: 25px;
`;

const PreviewBody = styled.div`
  background: #fff;
  padding: 25px;
  font-size: 14px;
  line-height: 1.7;
  img { max-width: 100%; height: auto; }
  a { color: #8d704a; }
`;

const PreviewFooter = styled.div`
  text-align: center;
  font-size: 10px;
  line-height: 1.8;
  color: #777169;
  padding-top: 25px;
`;

const FormActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 12px;
  padding-top: 20px;
  margin-top: 20px;
  border-top: 1px solid #eeeae3;
`;

const CancelButton = styled.button`
  padding: 12px 18px;
  border: 1px solid #ded9d0;
  border-radius: 5px;
  background: #fff;
  color: #625e57;
  cursor: pointer;
`;

const SaveCampaignButton = styled.button`
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 12px 19px;
  border: none;
  border-radius: 5px;
  background: #1d1c1a;
  color: #fff;
  cursor: pointer;
  &:disabled { opacity: 0.6; cursor: not-allowed; }
`;

const BackButton = styled.button`
  display: flex;
  align-items: center;
  gap: 6px;
  border: 1px solid #ded9d0;
  background: #fff;
  border-radius: 5px;
  padding: 10px 14px;
  cursor: pointer;
`;

const FormFeedback = styled.div`
  padding: 13px 15px;
  margin-top: 18px;
  border-radius: 5px;
  font-size: 12px;
  background: #fff5f5;
  border: 1px solid #e8caca;
  color: #a33a3a;
`;

const CampaignMessage = styled.div`
  padding: 35px;
  text-align: center;
  color: #777169;
  font-size: 13px;
`;
