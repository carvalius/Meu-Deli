UPDATE settings SET
  sponsor_enabled = CASE WHEN sponsor_demo_backup LIKE '{%' AND json_extract(sponsor_demo_backup, '$.sponsorEnabled') = 1 THEN 1 ELSE 0 END,
  sponsor_name = CASE WHEN sponsor_demo_backup LIKE '{%' THEN COALESCE(json_extract(sponsor_demo_backup, '$.sponsorName'), '') ELSE '' END,
  sponsor_text = CASE WHEN sponsor_demo_backup LIKE '{%' THEN COALESCE(json_extract(sponsor_demo_backup, '$.sponsorText'), '') ELSE '' END,
  sponsor_image_url = CASE WHEN sponsor_demo_backup LIKE '{%' THEN COALESCE(json_extract(sponsor_demo_backup, '$.sponsorImageUrl'), '') ELSE '' END,
  sponsor_link_kind = CASE WHEN sponsor_demo_backup LIKE '{%' AND json_extract(sponsor_demo_backup, '$.sponsorLinkKind') = 'instagram' THEN 'instagram' ELSE 'whatsapp' END,
  sponsor_link = CASE WHEN sponsor_demo_backup LIKE '{%' THEN COALESCE(json_extract(sponsor_demo_backup, '$.sponsorLink'), '') ELSE '' END,
  sponsor_clicks = CASE WHEN sponsor_demo_backup LIKE '{%' THEN COALESCE(json_extract(sponsor_demo_backup, '$.sponsorClicks'), 0) ELSE 0 END,
  sponsor_last_click_at = CASE WHEN sponsor_demo_backup LIKE '{%' THEN json_extract(sponsor_demo_backup, '$.sponsorLastClickAt') ELSE NULL END
WHERE sponsor_is_demo = 1;
--> statement-breakpoint
ALTER TABLE settings DROP COLUMN sponsor_is_demo;
--> statement-breakpoint
ALTER TABLE settings DROP COLUMN sponsor_demo_backup;
