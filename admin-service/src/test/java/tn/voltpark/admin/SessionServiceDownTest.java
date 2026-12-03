package tn.voltpark.admin;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** session-service arrete (connexion refusee) : 503 ProblemDetail. */
@SpringBootTest(properties = "voltpark.session-service.url=http://localhost:1")
@AutoConfigureMockMvc
class SessionServiceDownTest {

    @Autowired
    private MockMvc mvc;

    @Test
    void unreachableSessionServiceGives503() throws Exception {
        mvc.perform(get("/api/admin/overview"))
                .andExpect(status().isServiceUnavailable())
                .andExpect(content().contentType(MediaType.APPLICATION_PROBLEM_JSON));
    }
}
