"use client";
import { useEffect, useState } from 'react';
import { Alert, Button, Card, Form, Input, Space, Tag, Typography } from 'antd';
import { get, send, type Job } from '@/apis/saas.api';
import { useAuthStore } from '@/stores/auth.store';
import { Page, ErrorBox, JsonData } from './shared';
export function SampleJobsPage() {
    const writable = useAuthStore(s => s.session?.permissions.includes('sample.write'));
    const [attempt, setAttempt] = useState<{
        key: string;
        value: string;
    }>();
    const [job, setJob] = useState<Job>();
    const [error, setError] = useState<unknown>();
    const [busy, setBusy] = useState(false);
    const [until, setUntil] = useState(0);
    const [timedOut, setTimedOut] = useState(false);
    const jobId = job?.id;
    const jobState = job?.state;
    useEffect(() => {
        if (!jobId || jobState === 'Completed' || !until) return;
        let cancelled = false;
        let timer: ReturnType<typeof setTimeout>;
        async function poll() {
            if (cancelled) return;
            if (Date.now() >= until) { setTimedOut(true); return; }
            try {
                const next = await get<Job>('/dev/sample-jobs/' + jobId);
                if (cancelled) return;
                setJob(next);
                if (next.state !== 'Completed') timer = setTimeout(poll, 3000);
            } catch (error) { if (!cancelled) setError(error); }
        }
        timer = setTimeout(poll, 3000);
        return () => { cancelled = true; clearTimeout(timer); };
    }, [jobId, jobState, until]);
    async function submit(a: {
        key: string;
        value: string;
    }) { setBusy(true); setError(undefined); try {
        setJob(await send<Job>('/dev/sample-jobs', { value: a.value }, 'post', { 'Idempotency-Key': a.key }));
        setUntil(Date.now() + 120000);
        setTimedOut(false);
        setAttempt(undefined);
    }
    catch (e) {
        setError(e);
    }
    finally {
        setBusy(false);
    } }
    return <Page title="Tác vụ mẫu bất đồng bộ"><Alert type="info" title="Module này cần backend Development bật Saas:EnableSample và các worker RabbitMQ."/><ErrorBox error={error}/>{writable && <Card title="Tạo tác vụ"><Form onFinish={values => { const a = attempt ?? { key: crypto.randomUUID(), value: values.value }; setAttempt(a); void submit(a); }} layout="vertical"><Form.Item name="value" label="Nội dung" rules={[{ required: true, whitespace: true, max: 500 }]}><Input.TextArea disabled={!!attempt} rows={3} maxLength={500} showCount/></Form.Item><Space><Button type="primary" htmlType="submit" loading={busy}>{attempt ? 'Gửi lại cùng thao tác' : 'Tạo tác vụ'}</Button>{attempt && <Button disabled={busy} onClick={() => setAttempt(undefined)}>Bỏ thao tác đang chờ</Button>}</Space></Form></Card>}<Card title="Tra cứu tác vụ của bạn"><Input.Search placeholder="Job ID" loading={busy} onSearch={async (id) => { if (!id.trim())
        return; setBusy(true); setError(undefined); try {
        setJob(await get<Job>('/dev/sample-jobs/' + encodeURIComponent(id.trim())));
        setUntil(Date.now() + 120000);
        setTimedOut(false);
    }
    catch (e) {
        setError(e);
    }
    finally {
        setBusy(false);
    } }}/></Card>{job && <><Typography.Paragraph>Trạng thái: <Tag color={job.state === 'Completed' ? 'green' : 'blue'}>{job.state}</Tag></Typography.Paragraph>{timedOut && job.state !== 'Completed' && <Alert type="warning" title="Đã dừng chờ sau 2 phút. Tác vụ vẫn có thể đang xử lý." action={<Button onClick={() => { setUntil(Date.now() + 120000); setTimedOut(false); }}>Tiếp tục theo dõi</Button>}/>}<JsonData value={job}/></>}</Page>;
}
