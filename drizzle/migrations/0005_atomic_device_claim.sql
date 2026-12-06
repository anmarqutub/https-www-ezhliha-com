CREATE OR REPLACE FUNCTION public.claim_customer_device(p_user_id uuid, p_device_sid text, p_ip text, p_user_agent text)
RETURNS TABLE(status text, device_count bigint, address_count bigint)
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public
AS $$
DECLARE existing_device public.user_devices%ROWTYPE; approved_count bigint; allow_device boolean;
BEGIN
 PERFORM pg_advisory_xact_lock(hashtextextended(p_user_id::text, 0));
 SELECT * INTO existing_device FROM public.user_devices WHERE user_id = p_user_id AND device_sid = p_device_sid LIMIT 1;
 IF FOUND THEN
  UPDATE public.user_devices SET last_seen_at = now(), ip = p_ip, user_agent = p_user_agent WHERE id = existing_device.id;
  allow_device := existing_device.approved;
 ELSE
  SELECT count(*) INTO approved_count FROM public.user_devices WHERE user_id = p_user_id AND approved AND device_sid LIKE 'sid:%';
  allow_device := approved_count < 3;
  INSERT INTO public.user_devices(user_id, device_sid, ip, user_agent, approved, approved_at)
  VALUES(p_user_id, p_device_sid, p_ip, p_user_agent, allow_device, CASE WHEN allow_device THEN now() ELSE NULL END);
 END IF;
 RETURN QUERY SELECT CASE WHEN allow_device THEN 'approved' ELSE 'pending' END,
 count(DISTINCT d.device_sid), count(DISTINCT NULLIF(d.ip, ''))
 FROM public.user_devices d WHERE d.user_id = p_user_id AND d.device_sid LIKE 'sid:%';
END;
$$;
REVOKE ALL ON FUNCTION public.claim_customer_device(uuid, text, text, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_customer_device(uuid, text, text, text) TO service_role;